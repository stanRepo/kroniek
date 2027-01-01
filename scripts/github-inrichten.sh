#!/usr/bin/env bash
# Eenmalig, door de eigenaar van de repo. Vereist: gh auth login, en een remote 'origin'.
# Maakt labels en issues uit docs/backlog.json en stelt mergen en bescherming van main in.
# Opnieuw draaien kan: wat er al is, wordt overgeslagen.
set -euo pipefail
cd "$(dirname "$0")/.."
repo=$(node --input-type=module -e "import { repoSlug } from './scripts/lib.mjs'; console.log(repoSlug())")
echo "Repo: $repo"
gh api -X PATCH "repos/$repo" -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false -F allow_auto_merge=true -F delete_branch_on_merge=true >/dev/null
node scripts/issues.mjs
if gh api -X PUT "repos/$repo/branches/main/protection" --input - >/dev/null <<'JSON'
{"required_status_checks":{"strict":false,"contexts":["test"]},"enforce_admins":false,"required_pull_request_reviews":null,"restrictions":null,"allow_force_pushes":false,"allow_deletions":false}
JSON
then echo "main is beschermd: mergen kan pas als de tests slagen."
else echo "Bescherming van main lukte niet. Bij een gratis account kan dit alleen op een openbare repo. Merge dan zelf, als de controles groen zijn."
fi
