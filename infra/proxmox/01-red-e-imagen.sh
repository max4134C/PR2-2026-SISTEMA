#!/bin/bash
# Se ejecuta en el host Proxmox (pve-hci). Crea la red interna de las VMs y baja la imagen de Debian 13.
set -euo pipefail

# 1. Red interna vmbr1 (10.10.10.0/24) con salida a Internet por NAT y reenvío del puerto 8080 a la IP virtual
if ! grep -q 'iface vmbr1' /etc/network/interfaces; then
cat >> /etc/network/interfaces <<'EOF'

auto vmbr1
iface vmbr1 inet static
	address 10.10.10.1/24
	bridge-ports none
	bridge-stp off
	bridge-fd 0
	post-up   echo 1 > /proc/sys/net/ipv4/ip_forward
	post-up   iptables -t nat -A POSTROUTING -s 10.10.10.0/24 -o vmbr0 -j MASQUERADE
	post-down iptables -t nat -D POSTROUTING -s 10.10.10.0/24 -o vmbr0 -j MASQUERADE
	post-up   iptables -t nat -A PREROUTING -i vmbr0 -p tcp --dport 8080 -j DNAT --to-destination 10.10.10.100:3000
	post-down iptables -t nat -D PREROUTING -i vmbr0 -p tcp --dport 8080 -j DNAT --to-destination 10.10.10.100:3000
EOF
ifreload -a
fi
ip -br addr show vmbr1

# 2. Imagen cloud de Debian 13 (verificada con SHA512SUMS oficial)
mkdir -p /var/lib/vz/template/cache /root/hci
cd /root/hci
IMG=debian-13-genericcloud-amd64.qcow2
BASE=https://cloud.debian.org/images/cloud/trixie/latest
if [ ! -f "$IMG" ]; then
  wget -q "$BASE/$IMG" -O "$IMG"
fi
wget -q "$BASE/SHA512SUMS" -O SHA512SUMS
grep " $IMG\$" SHA512SUMS | sha512sum -c -

# 3. Node.js 24 (verificado con SHASUMS256 oficial)
NODEBASE=https://nodejs.org/dist/latest-v24.x
wget -q "$NODEBASE/SHASUMS256.txt" -O SHASUMS256.txt
NODETAR=$(grep -o 'node-v24[^ ]*-linux-x64.tar.xz' SHASUMS256.txt | head -1)
[ -f "$NODETAR" ] || wget -q "$NODEBASE/$NODETAR" -O "$NODETAR"
grep " $NODETAR\$" SHASUMS256.txt | sha256sum -c -
ln -sf "$NODETAR" node-linux-x64.tar.xz
echo RED-E-IMAGEN-OK
