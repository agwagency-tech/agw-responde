# AGW Responde

Recepcionista de voz con IA para pymes, con portal del cliente y panel de administración.

- Arquitectura: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Reglas para Claude Code: [CLAUDE.md](CLAUDE.md)
- Producto, diseño, base de datos, seguridad, estilo, pruebas y proveedores: carpeta [docs/](docs/)

## Arrancar en local

```bash
cp .env.example .env.local   # y rellena las variables de Supabase
npm install
npm run dev
```

`npm run check` ejecuta tipos, lint y tests; es lo mismo que corre GitHub Actions.
