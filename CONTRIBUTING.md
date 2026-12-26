# Contributing

## Add a plugin

1. Create a branch.
2. Create `plugins/<plugin-name>/` with a manifest at `.claude-plugin/plugin.json`:

   ```json
   {
     "name": "my-plugin",
     "version": "0.1.0",
     "description": "What the plugin does, in one sentence",
     "author": { "name": "Your Name" }
   }
   ```

3. Add at least one component, such as `skills/<skill-name>/SKILL.md`. See the [plugin guidelines](docs/PLUGIN-GUIDELINES.md).
4. Add an entry to `plugins` in `.claude-plugin/marketplace.json`:

   ```json
   {
     "name": "my-plugin",
     "source": "./plugins/my-plugin",
     "description": "What the plugin does, in one sentence"
   }
   ```

5. Test it locally, then open a pull request.

## Test locally

Run these from the repository root:

```bash
claude plugin validate . --strict
claude plugin validate ./plugins/my-plugin --strict
claude plugin marketplace add ./
claude plugin install my-plugin@ai-marketplace-example
```

Start a new session and try the plugin. After an edit, run `/reload-plugins` in the session.

If your plugin depends on another one from this repository, load them all without installing: `claude --plugin-dir ./plugins`. To run its evals, use `node scripts/eval.mjs my-plugin`.

Install the plugin even when validation passes: validation doesn't catch a missing source directory. To clean up, run `claude plugin marketplace remove ai-marketplace-example`, which also uninstalls its plugins.

## Pull request checklist

- [ ] Both validation commands pass
- [ ] The plugin installs and works in a new session
- [ ] The plugin has a `README.md` and a `CHANGELOG.md`
- [ ] Nothing in it points to a specific project, folder, or repository that users don't have
- [ ] The version follows the [release rules](docs/RELEASES.md)
- [ ] The change passes the [security checklist](docs/SECURITY.md#review-checklist)

## Maintainers: protect `main`

Recommended GitHub settings for `main`:

- Require a pull request and a review from code owners
- Require the `validate` status check
- Block force pushes
