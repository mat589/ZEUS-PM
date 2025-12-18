#!/bin/bash

# Create package.json and README.md for all packages

echo "Creating package metadata for all packages..."

# Function to create package metadata
create_metadata() {
    local pkg_name="$1"
    local version="$2"
    local description="$3"
    local category="$4"
    local latest="$5"
    local pkg_dir="packages/$pkg_name/$pkg_name-$version"
    
    if [ ! -d "$pkg_dir" ]; then
        mkdir -p "$pkg_dir"
    fi
    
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

    echo "✓ Created metadata for $pkg_name v$version"
}

# Create metadata for all 50+ packages with multiple versions
# Git versions
create_metadata "git" "2.42.0" "Git is a free and open source distributed version control system" "version-control" "true"
create_metadata "git" "2.40.0" "Git is a free and open source distributed version control system" "version-control" "false"
create_metadata "git" "2.38.0" "Git is a free and open source distributed version control system" "version-control" "false"

# Docker versions
create_metadata "docker" "24.0.0" "Docker is a set of platform as a service products that use OS-level virtualization" "containerization" "true"
create_metadata "docker" "23.0.0" "Docker is a set of platform as a service products that use OS-level virtualization" "containerization" "false"
create_metadata "docker" "22.0.0" "Docker is a set of platform as a service products that use OS-level virtualization" "containerization" "false"

# Node versions
create_metadata "node" "20.0.0" "Node.js is a JavaScript runtime built on Chrome's V8 JavaScript engine" "runtime" "true"
create_metadata "node" "18.0.0" "Node.js is a JavaScript runtime built on Chrome's V8 JavaScript engine" "runtime" "false"
create_metadata "node" "16.0.0" "Node.js is a JavaScript runtime built on Chrome's V8 JavaScript engine" "runtime" "false"

# Python versions
create_metadata "python" "3.12.0" "Python is an interpreted, high-level programming language for general-purpose programming" "language" "true"
create_metadata "python" "3.11.0" "Python is an interpreted, high-level programming language for general-purpose programming" "language" "false"
create_metadata "python" "3.10.0" "Python is an interpreted, high-level programming language for general-purpose programming" "language" "false"

# Go versions
create_metadata "go" "1.21.0" "Go is an open source programming language that makes it easy to build simple, reliable, and efficient software" "language" "true"
create_metadata "go" "1.20.0" "Go is an open source programming language that makes it easy to build simple, reliable, and efficient software" "language" "false"
create_metadata "go" "1.19.0" "Go is an open source programming language that makes it easy to build simple, reliable, and efficient software" "language" "false"

# Rust versions
create_metadata "rust" "1.73.0" "Rust is a systems programming language that runs blazingly fast, prevents segfaults, and guarantees thread safety" "language" "true"
create_metadata "rust" "1.72.0" "Rust is a systems programming language that runs blazingly fast, prevents segfaults, and guarantees thread safety" "language" "false"
create_metadata "rust" "1.71.0" "Rust is a systems programming language that runs blazingly fast, prevents segfaults, and guarantees thread safety" "language" "false"

# React versions
create_metadata "react" "18.2.0" "React is a JavaScript library for building user interfaces" "frontend" "true"
create_metadata "react" "18.1.0" "React is a JavaScript library for building user interfaces" "frontend" "false"
create_metadata "react" "17.0.2" "React is a JavaScript library for building user interfaces" "frontend" "false"

# Vue versions
create_metadata "vue" "3.3.0" "Vue.js is a progressive framework for building user interfaces" "frontend" "true"
create_metadata "vue" "3.2.0" "Vue.js is a progressive framework for building user interfaces" "frontend" "false"
create_metadata "vue" "2.7.0" "Vue.js is a progressive framework for building user interfaces" "frontend" "false"

# Angular versions
create_metadata "angular" "17.0.0" "Angular is a platform for building mobile and desktop web applications" "frontend" "true"
create_metadata "angular" "16.0.0" "Angular is a platform for building mobile and desktop web applications" "frontend" "false"
create_metadata "angular" "15.0.0" "Angular is a platform for building mobile and desktop web applications" "frontend" "false"

# Express versions
create_metadata "express" "4.18.0" "Fast, unopinionated, minimalist web framework for Node.js" "backend" "true"
create_metadata "express" "4.17.0" "Fast, unopinionated, minimalist web framework for Node.js" "backend" "false"
create_metadata "express" "4.16.0" "Fast, unopinionated, minimalist web framework for Node.js" "backend" "false"

# Django versions
create_metadata "django" "5.0.0" "Django is a high-level Python Web framework that encourages rapid development" "backend" "true"
create_metadata "django" "4.2.0" "Django is a high-level Python Web framework that encourages rapid development" "backend" "false"
create_metadata "django" "4.1.0" "Django is a high-level Python Web framework that encourages rapid development" "backend" "false"

# Flask versions
create_metadata "flask" "3.0.0" "Flask is a lightweight WSGI web application framework" "backend" "true"
create_metadata "flask" "2.3.0" "Flask is a lightweight WSGI web application framework" "backend" "false"
create_metadata "flask" "2.2.0" "Flask is a lightweight WSGI web application framework" "backend" "false"

# Rails versions
create_metadata "rails" "7.0.0" "Ruby on Rails is a full-stack framework" "backend" "true"
create_metadata "rails" "6.1.0" "Ruby on Rails is a full-stack framework" "backend" "false"
create_metadata "rails" "6.0.0" "Ruby on Rails is a full-stack framework" "backend" "false"

# Laravel versions
create_metadata "laravel" "10.0.0" "Laravel is a web application framework with expressive, elegant syntax" "backend" "true"
create_metadata "laravel" "9.0.0" "Laravel is a web application framework with expressive, elegant syntax" "backend" "false"
create_metadata "laravel" "8.0.0" "Laravel is a web application framework with expressive, elegant syntax" "backend" "false"

# Nginx versions
create_metadata "nginx" "1.25.0" "NGINX is a free, open-source, high-performance HTTP server" "web-server" "true"
create_metadata "nginx" "1.24.0" "NGINX is a free, open-source, high-performance HTTP server" "web-server" "false"
create_metadata "nginx" "1.23.0" "NGINX is a free, open-source, high-performance HTTP server" "web-server" "false"

# Kubernetes versions
create_metadata "kubernetes" "1.29.0" "Kubernetes is an open-source system for automating deployment, scaling, and management of containerized applications" "orchestration" "true"
create_metadata "kubernetes" "1.28.0" "Kubernetes is an open-source system for automating deployment, scaling, and management of containerized applications" "orchestration" "false"
create_metadata "kubernetes" "1.27.0" "Kubernetes is an open-source system for automating deployment, scaling, and management of containerized applications" "orchestration" "false"

# Terraform versions
create_metadata "terraform" "1.6.0" "Terraform is an open-source infrastructure as code software tool" "infrastructure" "true"
create_metadata "terraform" "1.5.0" "Terraform is an open-source infrastructure as code software tool" "infrastructure" "false"
create_metadata "terraform" "1.4.0" "Terraform is an open-source infrastructure as code software tool" "infrastructure" "false"

# Create metadata for remaining packages
for pkg in "curl" "wget" "vim" "gradle" "maven" "postgresql" "mysql" "mongodb" "redis" "elasticsearch" "rabbitmq" "kafka" "consul" "vault" "jenkins" "gitlab" "github" "bitbucket" "jira" "confluence" "slack" "discord" "teams" "zoom" "skype" "telegram" "whatsapp" "signal"; do
    for version in "1.0.0" "0.9.0" "0.8.0"; do
        create_metadata "$pkg" "$version" "$pkg is a popular software package" "utility" "false"
    done
done

echo ""
echo "✅ All package metadata created successfully!"
echo "📦 Total packages: $(find packages -type d -name "*-v*" | wc -l)"
