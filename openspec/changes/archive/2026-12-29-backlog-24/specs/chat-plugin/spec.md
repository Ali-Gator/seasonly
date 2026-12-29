## MODIFIED Requirements

### Requirement: The MCP endpoint is public and lists one tool

`/api/mcp` SHALL serve the Model Context Protocol over Streamable HTTP and SHALL answer requests that carry no credentials. Listing the tools SHALL return exactly one tool, the season quiz tool. Its name SHALL be at most 64 characters, and it SHALL have a human-readable title. Because the tool and its card never change, the endpoint SHALL NOT advertise `listChanged` for tools or resources, and a `subscriptions/listen` request SHALL end at once instead of holding its stream open. A batch that carries a cancellation of one of its own requests SHALL still answer every request in it and end. The endpoint keeps no state between calls, so a cancellation can only name a request sent with it, and SHALL be ignored.

#### Scenario: Listing the tools without credentials

- **WHEN** a client with no credentials initializes a session at `/api/mcp` and lists the tools
- **THEN** exactly one tool is listed, with a name of at most 64 characters and a title

#### Scenario: A subscription request ends at once

- **WHEN** a client sends `/api/mcp` a `subscriptions/listen` request that asks for `toolsListChanged` and `resourcesListChanged`
- **THEN** the response ends without waiting, and neither of the two is honored

#### Scenario: A batch that cancels its own call

- **WHEN** a client sends `/api/mcp` a JSON-RPC batch holding a tool call and a `notifications/cancelled` for that call, in either order
- **THEN** the response carries the call's result and ends without waiting

### Requirement: The tool is annotated read-only

The tool SHALL carry the annotations `readOnlyHint: true`, `destructiveHint: false` and `openWorldHint: false`, each set explicitly, and the annotation `title`, equal to the tool's top-level title. Its description SHALL say what the tool does, what each of the four answers means, and when the tool applies: when a person asks which color season they are, or which colors suit their natural coloring. The description SHALL NOT tell the model how to behave, SHALL NOT tell it to call other tools, and SHALL NOT promote Seasonly or any other product.

**Unenforced:** whether a description instructs the model or promotes a product is a semantic judgment. The phase review checks it, and so do both stores' reviews.

#### Scenario: The annotations

- **WHEN** the tools are listed
- **THEN** the tool's annotations are `readOnlyHint: true`, `destructiveHint: false` and `openWorldHint: false`

#### Scenario: The title annotation

- **WHEN** the tools are listed
- **THEN** the tool's `annotations.title` is set and equals its top-level `title`

#### Scenario: The description says when the tool applies

- **WHEN** the tools are listed
- **THEN** the tool's description names both questions it applies to: which color season a person is, and which colors suit their natural coloring
