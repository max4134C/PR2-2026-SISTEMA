#!/bin/bash
# Se ejecuta dentro de cada VM: bash 03-nodo.sh <1|2>
# Instala Node 24, la app del Sistema de hiperconvergencia y keepalived con la IP virtual 10.10.10.100.
set -euo pipefail
N=$1; OTRO=$((3 - N))
IFACE=$(ip -o -4 addr show | awk '/10\.10\.10\./{print $2; exit}')
PRIO=$([ "$N" = 1 ] && echo 150 || echo 100)
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq keepalived curl xz-utils qemu-guest-agent >/dev/null
systemctl enable --now qemu-guest-agent || true

# Node.js 24
mkdir -p /opt/node && tar -xJf /root/node-linux-x64.tar.xz -C /opt/node --strip-components=1
ln -sf /opt/node/bin/node /usr/local/bin/node

# App
rm -rf /opt/hci && mkdir -p /opt/hci /var/lib/hci
tar -xzf /root/app.tgz -C /opt/hci
id hci >/dev/null 2>&1 || useradd --system --home /var/lib/hci --shell /usr/sbin/nologin hci
chown -R hci:hci /var/lib/hci
install -m 600 /root/hci.env /etc/hci.env
cat >> /etc/hci.env <<EOF
NODE_NAME=vm-nodo$N
NODE_ROLE=primary
LAN_HOST=0.0.0.0
PORT=3000
PEER_URL=http://10.10.10.1$OTRO:3000
PEER_MODE=async
SQLITE_FILE=/var/lib/hci/nombres.sqlite
EOF
cat > /etc/systemd/system/hci.service <<'EOF'
[Unit]
Description=Sistema de hiperconvergencia (app)
After=network-online.target
Wants=network-online.target
[Service]
EnvironmentFile=/etc/hci.env
ExecStart=/usr/local/bin/node /opt/hci/src/server.js
User=hci
Restart=always
RestartSec=2
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now hci
systemctl restart hci

# keepalived: IP virtual 10.10.10.100 (nodo1 preferido); se mueve si la VM o la app caen
cat > /etc/keepalived/check_hci.sh <<'EOF'
#!/bin/sh
curl -fsS --max-time 2 http://127.0.0.1:3000/health/ready >/dev/null
EOF
chmod 755 /etc/keepalived/check_hci.sh
PASS=$(grep '^REPLICATION_TOKEN=' /etc/hci.env | cut -d= -f2 | cut -c1-8)
cat > /etc/keepalived/keepalived.conf <<EOF
global_defs {
  router_id hci-nodo$N
  enable_script_security
  script_user root
}
vrrp_script chk_hci {
  script "/etc/keepalived/check_hci.sh"
  interval 2
  fall 2
  rise 2
}
vrrp_instance HCI {
  state BACKUP
  interface $IFACE
  virtual_router_id 51
  priority $PRIO
  advert_int 1
  unicast_src_ip 10.10.10.1$N
  unicast_peer { 10.10.10.1$OTRO }
  authentication { auth_type PASS
    auth_pass $PASS }
  virtual_ipaddress { 10.10.10.100/24 dev $IFACE }
  track_script { chk_hci }
}
EOF
systemctl enable keepalived
systemctl restart keepalived
sleep 4
curl -fsS http://127.0.0.1:3000/health/ready; echo
ip -br addr show $IFACE
echo NODO-$N-OK
