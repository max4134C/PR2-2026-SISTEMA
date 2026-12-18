#!/bin/bash
# Se ejecuta en el host Proxmox. Crea las 2 VMs Debian 13 (1.5 GB cada una) con cloud-init.
set -euo pipefail
cd /root/hci
for i in 1 2; do
  ID=10$i
  if qm status $ID >/dev/null 2>&1; then echo "VM $ID ya existe"; continue; fi
  qm create $ID --name hci-nodo$i --memory 1536 --cores 2 --cpu host --ostype l26 \
    --net0 virtio,bridge=vmbr1 --scsihw virtio-scsi-single \
    --scsi0 local-lvm:0,import-from=/root/hci/debian-13-genericcloud-amd64.qcow2 \
    --ide2 local-lvm:cloudinit --boot order=scsi0 --serial0 socket --vga serial0 \
    --agent enabled=1 --onboot 1
  qm resize $ID scsi0 8G
  qm set $ID --ciuser root --sshkeys /root/hci/clave-pve.pub \
    --ipconfig0 ip=10.10.10.1$i/24,gw=10.10.10.1 --nameserver 10.0.2.3 --searchdomain lab
  qm start $ID
done
qm list
