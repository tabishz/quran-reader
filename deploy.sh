#!/bin/bash
source .env
set -euo pipefail

DELETE_FLAG=""
if [[ "${1:-}" == "--delete" ]]; then
  DELETE_FLAG="--delete"
fi

# This script deploys the contents of the src directory to a destination specified
# by the DEPLOY_DEST environment variable.

if [ -z "${REMOTE_SERVER:-}" ]; then
  echo "Error: REMOTE_SERVER environment variable is not set." >&2
  echo "Usage: REMOTE_SERVER=server_name which is setup with SSH keys " >&2
  exit 1
fi

if [ -z "${REMOTE_DESTINATION:-}" ]; then
  echo "Error: REMOTE_DESTINATION environment variable is not set." >&2
  echo "Usage: REMOTE_DESTINATION=/path/to/DEPLOY_DESTination" >&2
  exit 1
fi

#!/bin/bash
# Get the current branch name
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)

# Define the remote server and destination paths
DEPLOY_FOLDER='./dist/'

npm run build
# Determine the destination folder based on the branch name
if [[ "$CURRENT_BRANCH" == "develop" ]]; then
    DEST_FOLDER="sites/quran-dev"
    echo "Deploying to $REMOTE_DESTINATION/$DEST_FOLDER folder..."
elif [[ "$CURRENT_BRANCH" == "main" ]]; then
    DEST_FOLDER="islambooks/quran"
    echo "Deploying to $REMOTE_DESTINATION/$DEST_FOLDER folder..."
else
    DEST_FOLDER="sites/quran-preview"
    echo "Deploying to $REMOTE_DESTINATION/$DEST_FOLDER folder..."
fi

# Construct the full destination path
FULL_PATH="$REMOTE_DESTINATION/$DEST_FOLDER"
rsync -zaP $DELETE_FLAG --exclude=".git" --exclude=".env" $DEPLOY_FOLDER "$REMOTE_SERVER:$FULL_PATH"
