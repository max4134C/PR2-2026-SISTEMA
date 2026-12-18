#!/bin/bash
# Borra de ambas VMs los nombres de demostración (para repetir la demo limpia).
set -e
for n in 11 12; do ssh root@10.10.10.$n systemctl stop hci; done
for n in 11 12; do
  ssh root@10.10.10.$n "node -e \"const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('/var/lib/hci/nombres.sqlite');console.log('10.10.10.$n borrados:',d.prepare(\\\"DELETE FROM names WHERE name LIKE 'Demostraci%'\\\").run().changes)\"; chown -R hci:hci /var/lib/hci; systemctl start hci"
done
