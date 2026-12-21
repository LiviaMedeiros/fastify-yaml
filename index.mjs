import fp from 'fastify-plugin'
import { parse, stringify } from 'node:formats/yaml'

const YAML = 'application/yaml'
const config = new WeakMap()

const parseAccept = (header) =>
  header.split(',').map((part) => {
    const [type, ...params] = part.trim().split(';')
    const q = Number(params.map((p) => p.trim().split('=')).find(([k]) => k === 'q')?.[1] ?? 1)
    return { type: type.trim().toLowerCase(), q }
  })

const wantsYaml = (accept, mode) => {
  if (!accept)
    return mode === 'always'

  const ranges = parseAccept(accept)
  const explicit = ranges.find(({ type }) => type === YAML)
  if (explicit)
    return explicit.q > 0
  if (mode !== 'always')
    return false

  return ranges.some(({ type, q }) => q > 0 && (type === '*/*' || type === 'application/*'))
}

const appendVary = (reply, value) => {
  const current = reply.getHeader('vary')
  if (!current)
    return reply.header('vary', value)

  const list = Array.isArray(current) ? current.join(', ') : String(current)
  if (list.split(',').some((v) => v.trim().toLowerCase() === value.toLowerCase()))
    return reply

  return reply.header('vary', `${list}, ${value}`)
}

async function yamlParser (request, body) {
  const { parseOptions } = config.get(this)

  try {
    return parse(body, parseOptions)
  } catch (error) {
    throw Object.assign(new Error(`Invalid YAML body: ${error.message}`), {
      statusCode: 400,
      code: 'FST_YAML_PARSE_ERROR',
    })
  }
}

async function preSerialization (request, reply, payload) {
  const { serialize, serializeYaml } = config.get(this)
  appendVary(reply, 'Accept')

  if (!wantsYaml(request.headers.accept, serialize))
    return payload

  reply.type(YAML).serializer(serializeYaml)
  return payload
}

async function onSend (request, reply, payload) {
  const { serialize, serializeYaml } = config.get(this)
  appendVary(reply, 'Accept')

  if (!wantsYaml(request.headers.accept, serialize))
    return payload
  if (!String(reply.getHeader('content-type') ?? '').startsWith('application/json'))
    return payload

  // the error path skips preSerialization and ignores reply.serializer(), so
  // the payload is already a JSON string by the time it gets here
  try {
    reply.type(YAML)
    return serializeYaml(JSON.parse(payload))
  } catch {
    return payload
  }
}

async function fastifyYaml (fastify, opts = {}) {
  const {
    parse: enableParse = true,
    serialize = 'auto',
    errors = false,
    bodyLimit,
    parseOptions,
    stringifyOptions,
  } = opts

  config.set(fastify, {
    serialize,
    parseOptions,
    serializeYaml: (payload) => stringify(payload, stringifyOptions),
  })

  if (enableParse)
    fastify.addContentTypeParser(YAML, { parseAs: 'buffer', bodyLimit }, yamlParser)

  if (!serialize)
    return

  fastify.addHook('preSerialization', preSerialization)

  if (errors)
    fastify.addHook('onSend', onSend)
}

export default fp(fastifyYaml, { name: 'fastify-yaml', fastify: '6.x' })
