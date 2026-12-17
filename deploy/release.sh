#!/usr/bin/env bash
# Install this file separately on the Swarm host. Never source scripts from a deployment.
set -euo pipefail
cd "$HOME/touks"
exec 9>release.lock
flock -n 9 || exit 0
export GIT_TERMINAL_PROMPT=0
sha=$(timeout 20 git --git-dir=repo ls-remote --exit-code origin refs/heads/main | cut -f1)
[[ $sha =~ ^[0-9a-f]{40}$ ]]
current=$(docker service inspect touks --format '{{.Spec.TaskTemplate.ContainerSpec.Image}}')
[[ $current == "touks:$sha" ]] && exit 0
api=https://api.github.com/repos/lihtsaltrobi/suur_touksivargus/deployments
request=$(curl --fail --silent --show-error --max-time 15 "$api?environment=production&sha=$sha&per_page=5" |
  python3 -c 'import json,sys
for item in json.load(sys.stdin):
    if (item["creator"]["login"]=="github-actions[bot]" and item["sha"]==sys.argv[1]
        and item["task"]=="deploy:touks" and item["environment"]=="production"):
        print(int(item["id"]))
        break' "$sha")
[[ -n $request ]] || exit 0
[[ ! -e attempted || $(cat attempted) != "$request" ]] || exit 0
echo "Deploying $sha from request $request"
git --git-dir=repo fetch -q --depth=1 origin refs/heads/main
test "$(git --git-dir=repo rev-parse FETCH_HEAD)" = "$sha"
git --git-dir=repo archive --format=tar --output=build/release.tar "$sha" -- public server server.mjs package.json
# --pull: a cached node:26-alpine would otherwise never receive Node or Alpine security fixes.
docker build --pull --network=none --quiet -t "touks:$sha" build
echo "$request" > attempted
docker service update --quiet --no-resolve-image --image "touks:$sha" --env-add "REVISION=$sha" touks
test "$(docker service inspect touks --format '{{.Spec.TaskTemplate.ContainerSpec.Image}}')" = "touks:$sha"
# Only remove older tags of this game. Keep both active and rollback versions.
while read -r tag; do
  if [[ $tag =~ ^touks:[0-9a-f]{40}$ && $tag != "$current" && $tag != "touks:$sha" ]]; then
    docker image rm "$tag" || true
  fi
done < <(docker image ls touks --format '{{.Repository}}:{{.Tag}}')
echo "Live $sha"