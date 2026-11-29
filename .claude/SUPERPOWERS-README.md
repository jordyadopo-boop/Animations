# Superpowers (obra/superpowers) — copie locale

Le plugin **Superpowers** de Jesse Vincent (MIT, v7.0.2, commit 22f0b46) est copié ici
dans `.claude/skills/` : les sessions Claude Code web/mobile n'installent pas les plugins
déclarés dans `settings.json` (voir le commit qui a fait la même chose pour ECC).

15 skills : brainstorming, writing-plans, executing-plans, subagent-driven-development,
dispatching-parallel-agents, test-driven-development, systematic-debugging,
verification-before-completion, requesting-code-review, receiving-code-review,
using-git-worktrees, finishing-a-development-branch, writing-skills, using-superpowers,
diagnosing-superpowers.

Non copié : le hook SessionStart du plugin (il injecte « using-superpowers » à chaque démarrage).
Sur un poste local, l'installation complète se fait avec :
  /plugin marketplace add obra/superpowers-marketplace
  /plugin install superpowers@superpowers-marketplace
Le plugin est aussi disponible dans l'Anthropic Directory (claude.ai → Plugins → « Superpowers »).
