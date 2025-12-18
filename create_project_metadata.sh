#!/bin/bash

echo "Creating project metadata..."

# Function to create project metadata
create_project_metadata() {
    local project_name="$1"
    local version="$2"
    local description="$3"
    local project_dir="projects/$project_name/$project_name-$version"
    
    if [ ! -d "$project_dir" ]; then
        mkdir -p "$project_dir"
    fi
    
    # Create project package.json
    cat > "$project_dir/package.json" << EOL
{
  "name": "$project_name",
  "version": "$version",
  "description": "$description",
  "type": "project",
  "author": "Zeus PM Team",
  "license": "MIT",
  "main": "index.js",
  "scripts": {
    "start": "echo '$project_name v$version started successfully'",
    "dev": "echo '$project_name v$version development mode'",
    "build": "echo '$project_name v$version build completed'"
  },
  "keywords": ["$project_name", "project", "template"],
  "ZeusMetadata": {
    "projectType": "application",
    "releaseDate": "2023-12-01",
    "features": [
      "Ready to use",
      "Customizable",
      "Production ready"
    ]
  }
}
EOL

    # Create project README.md
    cat > "$project_dir/README.md" << EOL
# $project_name v$version

$description

## Installation

\`\`\`bash
zeus project install $project_name
\`\`\`

## Usage

\`\`\`bash
cd $project_name-$version
npm start
\`\`\`

## Project Structure

- **Version**: $version
- **Type**: Application
- **Status**: Production Ready

## Features

- Modern architecture
- Easy to customize
- Well documented
- Production ready

## License

MIT
EOL

    echo "✓ Created metadata for $project_name v$version"
}

# Create project versions
# matin project versions
create_project_metadata "matin" "v1" "Matin Project Version 1 - Basic template with essential features"
create_project_metadata "matin" "v2" "Matin Project Version 2 - Enhanced features with improved UI"
create_project_metadata "matin" "v3" "Matin Project Version 3 - Full-featured version with advanced capabilities"

# my-web-app project versions
create_project_metadata "my-web-app" "v1" "My Web App Version 1 - Simple web application template"
create_project_metadata "my-web-app" "v2" "My Web App Version 2 - Web app with modern framework integration"
create_project_metadata "my-web-app" "v3" "My Web App Version 3 - Full-stack web application with database"

# my-cli-tool project versions
create_project_metadata "my-cli-tool" "v1" "My CLI Tool Version 1 - Basic command line interface tool"
create_project_metadata "my-cli-tool" "v2" "My CLI Tool Version 2 - Enhanced CLI tool with additional commands"

echo ""
echo "✅ All project metadata created successfully!"
echo "📁 Total project versions: $(find projects -type d -name "*-v*" | wc -l)"
