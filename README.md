# fastify-yaml

YAML request parsing and response serialisation for Fastify, backed by Node's
built-in [`node:formats/yaml`](https://nodejs.org/api/formats.html).

No dependencies beyond `fastify-plugin`.

## Install

```bash
npm install fastify-yaml
```

## Options

- `parse` (boolean, default `true`): whether we parse yaml requests
- `serialize` ('auto' | 'always' | false, default `'auto'`): whether we serialize response to yaml only when client asks, or always, or never
- `errors` (boolean, default `false`): whether we also reserialize unhandled errors as yaml
- `bodyLimit` (number, default inherited from Fastify): max request body size
- `parseOptions` (object, default `{}`): forwarded as second argument to `node:formats/yaml.parse()`
- `stringifyOptions` (object, default `{}`): forwarded as second argument to `node:formats/yaml.stringify()`

## License

MIT
