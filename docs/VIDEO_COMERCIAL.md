# Vídeo comercial

**Enlace al vídeo:** _pendiente de subir_ (3 a 5 minutos).

## Guion (≈4 minutos)

| Tiempo | Escena | Qué se ve | Narración |
|---|---|---|---|
| 0:00–0:30 | El problema | Página con error «sin conexión»; reloj avanzando | «Cuando el único servidor de tu negocio falla, tus clientes se quedan sin servicio y tú pierdes ventas y datos.» |
| 0:30–1:00 | La solución | Diagrama de arquitectura del README | «Sistema de hiperconvergencia: dos servidores virtuales en Proxmox que se cubren entre sí, con software libre y el hardware que ya tienes.» |
| 1:00–1:40 | Cómo funciona | Panel de Proxmox con hci-nodo1 y hci-nodo2 en verde | «Ambos nodos tienen la aplicación y los datos. Una IP virtual siempre apunta al nodo sano.» |
| 1:40–2:40 | Demostración | Guardar un nombre → Stop en hci-nodo1 → F5 muestra vm-nodo2 → guardar otro nombre | «Apagamos de golpe el servidor principal… en menos de 5 segundos el respaldo toma el control y seguimos trabajando sin perder nada.» |
| 2:40–3:10 | Recuperación | Start en hci-nodo1 → la app vuelve a vm-nodo1 con todos los nombres | «Cuando el servidor vuelve, se pone al día solo y retoma su lugar.» |
| 3:10–3:40 | Beneficios | Tarjetas: 3–5 s de conmutación · 0 datos perdidos · 0 en licencias · despliegue en 1 hora | «Alta disponibilidad sin costos de licencia, documentada y lista para crecer.» |
| 3:40–4:00 | Cierre | Logo/título y enlace al repositorio | «Sistema de hiperconvergencia: tu servicio siempre en pie.» |

## Material

- Capturas listas en [docs/evidencias](evidencias/).
- Para grabar la demo en vivo: OBS Studio o la grabadora de Xbox Game Bar (Win + Alt + R) mientras se sigue el [manual de usuario](manuales/MANUAL_USUARIO.md#5-demostrar-la-conmutación-automática).
