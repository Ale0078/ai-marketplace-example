# Releases

## Versions

Set `version` in the plugin's `plugin.json` only, not in the marketplace entry. If both are set, `plugin.json` wins.

**Change `version` in every release.** Users keep their cached copy until it changes, so commits without a version change never reach them.

Use [semantic versioning](https://semver.org):

| Change | Bump |
| :- | :- |
| Fix with no change in how the plugin is used | Patch |
| New skill, agent, or option | Minor |
| Removed or renamed component, or changed behavior | Major |

## Release a plugin

The scripts need `git`, `jq`, and Claude Code. They change files only: you commit, and nothing is pushed for you.

For the first release, keep the `version` you set in `plugin.json` and start at step 2.

1. Validate the plugin and raise its version:

   ```bash
   scripts/release.sh my-plugin minor
   ```

   The second argument is `patch`, `minor`, `major`, or an exact version.

2. Add a section for the version to the plugin's `CHANGELOG.md`, with the date and what changed for users.
3. Commit, and open a pull request.
4. Merge it to `main`. The release is now available.
5. Tag the release from an up-to-date `main`:

   ```bash
   claude plugin tag plugins/my-plugin --push
   ```

   This creates a tag such as `my-plugin--v1.2.0`. Rollbacks need it, so tag every release.

## Release plugins that depend on each other

`sdd-engineering` and `architecture-review` list other plugins in `dependencies` with a version range, such as `^1.0.0`.

- **Tag every release of a dependency.** Claude Code picks the highest tag that fits the range, so an untagged release may not reach the users of the plugins that need it.
- **Tag dependencies first:** `engineering-paved-path` and `research-tools`, then `architecture-review`, then `sdd-engineering`.
- **Removing or renaming a skill or an agent is a major release.** Other plugins call it by name. Update their files and their version range in the same pull request.

## Channels: `main` and `stable`

A channel is a branch of this repository that users choose when they add the marketplace.

| Branch | Serves | Add it with |
| :- | :- | :- |
| `main` | The newest release | `Ale0078/ai-marketplace-example` |
| `stable` | The last release that has proved itself | `Ale0078/ai-marketplace-example#stable` |

A merge to `main` doesn't change `stable`. Users can follow one channel at a time, because both have the same marketplace name.

**Switch a project to another channel.** Use `#main` or `#stable` in the first command. The update also works when the version on the other channel is lower:

```bash
claude plugin marketplace add Ale0078/ai-marketplace-example#stable --scope project
claude plugin marketplace update ai-marketplace-example
claude plugin update sdd-engineering@ai-marketplace-example --scope project
```

Repeat the last command for each plugin whose version differs between the channels. Then start a new session.

**Move `stable` to a newer release** once its evals pass and it has worked in a real project. Use a release tag, and never force the push:

```bash
git fetch origin --tags
git push origin 'sdd-engineering--v1.1.0^{commit}:refs/heads/stable'
```

This moves all plugins to their state at that tag.

## Roll back a release

If a release on `main` is broken, projects can switch to `stable` right away. That helps one project. To fix it for everybody, publish a rollback.

A published rollback is a new release with the old files. For example, if 1.3.0 is broken, the files from 1.2.0 are released as 1.3.1. This keeps versions increasing, so nobody has to work out which 1.2.0 they have.

1. Restore the last good version:

   ```bash
   git fetch --tags
   scripts/rollback.sh my-plugin 1.2.0
   ```

2. Review the staged changes with `git diff --cached`.
3. Commit, merge, and tag as for any other release.

The script restores only the plugin's directory. If the plugin's entry in `marketplace.json` also changed, fix it by hand. Never move or delete a published tag.

Users get the rollback the same way as any update. If the broken release is harmful, tell them to run `claude plugin disable my-plugin@ai-marketplace-example` until they have updated.

## How users get updates

Auto-update is off by default for this marketplace. Users can turn it on in `/plugin` under **Marketplaces**, or update in the shell:

```bash
claude plugin marketplace update ai-marketplace-example
claude plugin update <plugin>@ai-marketplace-example
```

Run both commands: the first refreshes the catalog, and without it the second can report an old version as the latest. The update loads in the next session, or after `/reload-plugins`.

## Rename or remove a plugin

Record the change in a top-level `renames` map in `marketplace.json`, so that existing installs migrate:

```json
{
  "renames": {
    "old-name": "new-name",
    "removed-plugin": null
  }
}
```

Never edit or delete earlier entries. If a plugin is renamed again, add another one.
