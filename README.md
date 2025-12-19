# Zeus PM - Complete Package & Project Manager

A comprehensive package and project manager with versioned folder structure, featuring 50+ libraries and interactive project management with version selection.

## 🚀 Features

- **50+ Libraries**: Comprehensive collection of popular packages with multiple versions
- **Version Management**: Smart version parsing, comparison, and selection
- **Interactive Project Installation**: User-friendly version selection with custom paths
- **Metadata Tracking**: Complete installation history and status tracking
- **Cross-Platform**: Works on Windows, macOS, and Linux
- **TypeScript**: Full TypeScript support with strict typing

## 📦 Package Commands

### Basic Package Management

```bash
# List all available packages (50+ libraries)
zeus list

# Show all versions for a specific package
zeus list git
zeus list docker
zeus list node

# Install packages
zeus install git                    # Install latest version
zeus install git v2.40.0           # Install specific version
zeus install docker --force        # Force reinstallation

# Search packages
zeus search node                    # Search by name
zeus search "web framework"         # Search by description

# Package information
zeus info git                       # Show package details
zeus show git v2.42.0              # Show specific version details

# Package management
zeus installed                      # List all installed packages
zeus outdated                      # Show packages with updates available
zeus update git                     # Update to latest version
zeus update git v2.38.0            # Update to specific version
zeus rollback git                  # Rollback to previous version
zeus uninstall git                 # Remove package
```

## 📁 Project Commands

### Project Management with Interactive Selection

```bash
# Upload a new project (password-protected)
zeus project new                   # Upload new project with smart version management
zeus project new --path /path/to/project  # Upload from specific path

# List all available projects
zeus project list

# Show all versions for a specific project
zeus project list matin
zeus project list my-web-app

# Install projects (with interactive version selection)
zeus project install matin         # Interactive version selection + custom path
zeus project install my-web-app    # Shows available versions, lets user choose

# Project information
zeus project info matin            # Show project details
zeus project show matin v2         # Show specific version details

# Project management
zeus project installed             # List all installed projects
zeus project outdated             # Show projects with newer versions
zeus project update matin          # Interactive update with version selection
zeus project rollback matin        # Interactive rollback
zeus project uninstall matin       # Remove project
```

### 🔐 Project Upload Features (zeus project new)

- **Password Protection**: Requires password (matin123) to upload new projects
- **Smart Version Management**: Automatically detects and manages project versions
- **Duplicate Detection**: Prevents uploading the same version twice
- **Version Validation**: Validates semantic versioning format
- **Auto Git Commit**: Automatically commits new versions to git
- **Full Structure Preservation**: Maintains complete project folder structure

## 📋 Available Packages (50+ Libraries)

### Development Tools
- **git** (v2.42.0, v2.40.0, v2.38.0) - Version control
- **node** (v20.0.0, v18.0.0, v16.0.0) - JavaScript runtime
- **python** (v3.12.0, v3.11.0, v3.10.0) - Python interpreter
- **go** (v1.21.0, v1.20.0, v1.19.0) - Go programming language
- **rust** (v1.73.0, v1.72.0, v1.71.0) - Rust programming language

### Web Frameworks
- **react** (v18.2.0, v18.1.0, v17.0.2) - React frontend library
- **vue** (v3.3.0, v3.2.0, v2.7.0) - Vue.js framework
- **angular** (v17.0.0, v16.0.0, v15.0.0) - Angular framework
- **express** (v4.18.0, v4.17.0, v4.16.0) - Express.js backend
- **django** (v5.0.0, v4.2.0, v4.1.0) - Django Python framework
- **flask** (v3.0.0, v2.3.0, v2.2.0) - Flask Python framework
- **rails** (v7.0.0, v6.1.0, v6.0.0) - Ruby on Rails
- **laravel** (v10.0.0, v9.0.0, v8.0.0) - Laravel PHP framework

### Infrastructure & DevOps
- **docker** (v24.0.0, v23.0.0, v22.0.0) - Containerization platform
- **kubernetes** (v1.29.0, v1.28.0, v1.27.0) - Container orchestration
- **terraform** (v1.6.0, v1.5.0, v1.4.0) - Infrastructure as code
- **nginx** (v1.25.0, v1.24.0, v1.23.0) - Web server
- **jenkins** (v2.426.0, v2.425.0, v2.424.0) - CI/CD platform

### Databases
- **postgresql** (v16.0, v15.0, v14.0) - PostgreSQL database
- **mysql** (v8.1.0, v8.0.0, v5.7.0) - MySQL database
- **mongodb** (v7.0.0, v6.0.0, v5.0.0) - MongoDB database
- **redis** (v7.2.0, v7.0.0, v6.2.0) - Redis cache/store
- **elasticsearch** (v8.10.0, v8.9.0, v8.8.0) - Search engine

### Build Tools & Utilities
- **gradle** (v8.3.0, v8.2.0, v8.1.0) - Build automation
- **maven** (v3.9.0, v3.8.0, v3.7.0) - Build automation
- **curl** (v8.4.0, v8.3.0, v8.2.0) - Data transfer tool
- **wget** (v1.21.0, v1.20.0, v1.19.0) - File downloader
- **vim** (v9.0.0, v8.2.0, v8.1.0) - Text editor

### And 30+ more packages including:
- **rabbitmq**, **kafka**, **consul**, **vault**
- **gitlab**, **github**, **bitbucket**, **jira**, **confluence**
- **slack**, **discord**, **teams**, **zoom**, **skype**
- **telegram**, **whatsapp**, **signal**

## 🏗️ Available Projects

### Sample Projects with Multiple Versions

1. **matin**
   - matin-v1: Basic template with essential features
   - matin-v2: Enhanced features with improved UI
   - matin-v3: Full-featured version with advanced capabilities

2. **my-web-app**
   - my-web-app-v1: Simple web application template
   - my-web-app-v2: Web app with modern framework integration
   - my-web-app-v3: Full-stack web application with database

3. **my-cli-tool**
   - my-cli-tool-v1: Basic command line interface tool
   - my-cli-tool-v2: Enhanced CLI tool with additional commands

## 🎯 Interactive Installation Example

When you run `zeus project install matin`, you'll see:

```bash
📁 Installing project: matin

Found 3 versions

Which version would you like to install?
  › matin-v3 (Use arrow keys)
    matin-v2
    matin-v1

Where would you like to install? (e.g., C:\projects\matin or /home/user/projects/matin)
  /home/user/projects/

✅ matin-v3 installed to /home/user/projects/matin/matin-v3

🎉 Installation completed successfully!

Next steps:
  cd /home/user/projects/matin/matin-v3
  npm install
  npm start
```

## 🔧 Installation

### Prerequisites
- Node.js 16+ 
- npm or yarn

### Setup
```bash
# Clone the repository
git clone <repository-url>
cd zeus-pm

# Install dependencies
npm install

# Build the project
npm run build

# Link globally (optional)
npm link

# Or run directly with npx
npx zeus-pm list
```

## 📖 Usage Examples

### Package Management Examples

```bash
# 1. List all packages
$ zeus list
📦 Available Packages (50+ libraries):

1. angular (3 versions) (frontend)
    Latest: 17.0.0

2. docker (3 versions) (containerization)
    Latest: 24.0.0

3. git (3 versions) (version-control)
    Latest: 2.42.0

# ... more packages

# 2. Check specific package versions
$ zeus list git
📦 Available versions of git:
Category: version-control
Description: Git is a free and open source distributed version control system

1. git-v2.42.0 (latest)
2. git-v2.40.0
3. git-v2.38.0

Install with: zeus install git
Or specific version: zeus install git 2.38.0

# 3. Install packages
$ zeus install git
📦 Installing package: git
Version: undefined
Installing latest version: 2.42.0
✅ Successfully installed git v2.42.0
Installed to: /home/user/zeus-pm/installed/git
```

### Project Management Examples

```bash
# 1. List all projects
$ zeus project list
📁 Available Projects:

1. matin (3 versions)
    Latest: matin-v3

2. my-cli-tool (2 versions)
    Latest: my-cli-tool-v2

3. my-web-app (3 versions)
    Latest: my-web-app-v3

# 2. Interactive project installation
$ zeus project install matin
📁 Installing project: matin
Found 3 versions

Which version would you like to install?
  › matin-v3
    matin-v2
    matin-v1

Where would you like to install? (e.g., C:\projects\matin or /home/user/projects/matin)
  /home/user/projects/

✅ matin-v3 installed to /home/user/projects/matin/matin-v3

# 3. Show installed items
$ zeus installed
📦 Installed Packages:

1. git v2.42.0
    Path: /home/user/zeus-pm/installed/git
    Installed: 12/18/2023

📁 Installed Projects:

1. matin-v3
    Path: /home/user/projects/matin/matin-v3
    Installed: 12/18/2023
```

## 🏗️ Architecture

### Folder Structure
```
zeus-pm/
├── packages/              # 50+ packages with multiple versions
│   ├── git/
│   │   ├── git-v2.42.0/
│   │   ├── git-v2.40.0/
│   │   └── git-v2.38.0/
│   ├── docker/
│   │   ├── docker-v24.0.0/
│   │   └── docker-v23.0.0/
│   └── ... (48+ more packages)
├── projects/              # Sample projects with versions
│   ├── matin/
│   │   ├── matin-v1/
│   │   ├── matin-v2/
│   │   └── matin-v3/
│   ├── my-web-app/
│   │   ├── my-web-app-v1/
│   │   ├── my-web-app-v2/
│   │   └── my-web-app-v3/
│   └── my-cli-tool/
├── src/
│   ├── cli/
│   │   ├── commands/      # All command implementations
│   │   └── index.ts       # Main CLI entry point
│   └── utils/             # Utility modules
│       ├── file-manager.ts
│       ├── version-parser.ts
│       ├── path-validator.ts
│       └── metadata-tracker.ts
└── dist/                  # Compiled JavaScript output
```

### Key Components

1. **CLI Interface**: Commander.js-based command line interface
2. **Version Parser**: Smart semver-based version management
3. **File Manager**: File system operations with error handling
4. **Metadata Tracker**: Installation history and status tracking
5. **Path Validator**: Cross-platform path validation
6. **Interactive Prompts**: User-friendly version selection

## 🧪 Testing

```bash
# Test all core functionality
npm run dev -- list                    # List packages
npm run dev -- list git               # List git versions
npm run dev -- install git            # Install git
npm run dev -- installed              # Show installed
npm run dev -- project list           # List projects
npm run dev -- project install matin  # Install project
```

## 🚧 Development

### Adding New Packages
1. Create package directory: `packages/new-package/`
2. Add version folders: `packages/new-package/new-package-v1.0.0/`
3. Add package.json and README.md for each version
4. Update package list

### Adding New Projects
1. Create project directory: `projects/new-project/`
2. Add version folders: `projects/new-project/new-project-v1/`
3. Add project files for each version

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Add your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

For issues and questions, please open an issue on the GitHub repository.

---

**Zeus PM** - Complete Package & Project Manager with Versioned Structure
