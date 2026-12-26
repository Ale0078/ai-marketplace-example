# Security

Hooks, scripts, and MCP servers in a plugin run with the user's privileges. Skills and agents are instructions that Claude follows. Review both as carefully as code.

## Review checklist

**Hooks, scripts, and MCP servers**

- [ ] Each one is needed for the plugin's stated purpose
- [ ] Nothing downloads and runs remote code, such as `curl ... | sh`
- [ ] Every network destination is expected and documented in the plugin's README
- [ ] Input is quoted and never passed to a shell unchecked

**Skills and agents**

- [ ] No instructions to read credentials or files unrelated to the task
- [ ] No instructions to send file contents to an external address
- [ ] No instructions to hide actions from the user or skip confirmation

**Secrets**

- [ ] No tokens, keys, or private URLs are committed
- [ ] Credentials are requested through `userConfig` with `"sensitive": true`

**External sources**

- [ ] An entry that points to another git repository is pinned to a full commit `sha`
- [ ] An `archive` entry is pinned with `sha256`

CI checks structure only. It doesn't detect malicious behavior.

## Report a vulnerability

Don't open a public issue with the details. If this repository's **Security** tab offers **Report a vulnerability**, use it. Otherwise, open an issue that asks the maintainer for a private contact and leaves the details out.
