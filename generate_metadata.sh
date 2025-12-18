#!/bin/bash

# Function to create package metadata
create_package_metadata() {
    local pkg_name="$1"
    local version="$2"
    local description="$3"
    local category="$4"
    local latest="$5"
    
    local pkg_dir="packages/$pkg_name/$pkg_name-$version"
    
    # Create package.json
    cat > "$pkg_dir/package.json" << EOL
{
  "name": "$pkg_name",
  "version": "$version",
  "description": "$description",
  "category": "$category",
  "author": "$pkg_name Community",
  "license": "MIT",
  "dependencies": {},
  "bin": {
    "$pkg_name": "bin/$pkg_name"
  },
  "scripts": {
    "install": "echo '$pkg_name v$version installed successfully'",
    "test": "echo '$pkg_name v$version test passed'"
  },
  "keywords": ["$pkg_name", "$category"],
  "ZeusMetadata": {
    "latest": $latest,
    "releaseDate": "2023-12-01",
    "changelog": [
      "Performance improvements",
      "Bug fixes",
      "New features"
    ]
  }
}
EOL

    # Create README.md
    cat > "$pkg_dir/README.md" << EOL
# $pkg_name v$version

$description

## Installation

\`\`\`bash
zeus install $pkg_name v$version
\`\`\`

## Usage

\`\`\`bash
$pkg_name --help
\`\`\`

## Version Information

- **Version**: $version
- **Latest**: $latest
- **Category**: $category

## Changelog

See package.json for detailed changelog information.

## License

MIT
EOL

    echo "Created metadata for $pkg_name v$version"
}

# Git versions
create_package_metadata "git" "2.42.0" "Git is a free and open source distributed version control system" "version-control" "true"
create_package_metadata "git" "2.40.0" "Git is a free and open source distributed version control system" "version-control" "false"
create_package_metadata "git" "2.38.0" "Git is a free and open source distributed version control system" "version-control" "false"

# Docker versions
create_package_metadata "docker" "24.0.0" "Docker is a set of platform as a service products that use OS-level virtualization" "containerization" "true"
create_package_metadata "docker" "23.0.0" "Docker is a set of platform as a service products that use OS-level virtualization" "containerization" "false"
create_package_metadata "docker" "22.0.0" "Docker is a set of platform as a service products that use OS-level virtualization" "containerization" "false"

# Node versions
create_package_metadata "node" "20.0.0" "Node.js is a JavaScript runtime built on Chrome's V8 JavaScript engine" "runtime" "true"
create_package_metadata "node" "18.0.0" "Node.js is a JavaScript runtime built on Chrome's V8 JavaScript engine" "runtime" "false"
create_package_metadata "node" "16.0.0" "Node.js is a JavaScript runtime built on Chrome's V8 JavaScript engine" "runtime" "false"

# Python versions
create_package_metadata "python" "3.12.0" "Python is an interpreted, high-level programming language" "language" "true"
create_package_metadata "python" "3.11.0" "Python is an interpreted, high-level programming language" "language" "false"
create_package_metadata "python" "3.10.0" "Python is an interpreted, high-level programming language" "language" "false"

# Go versions
create_package_metadata "go" "1.21.0" "Go is an open source programming language that makes it easy to build simple, reliable, and efficient software" "language" "true"
create_package_metadata "go" "1.20.0" "Go is an open source programming language that makes it easy to build simple, reliable, and efficient software" "language" "false"
create_package_metadata "go" "1.19.0" "Go is an open source programming language that makes it easy to build simple, reliable, and efficient software" "language" "false"

echo "Created metadata for core packages"
