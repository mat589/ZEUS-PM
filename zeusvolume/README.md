# ZeusVolume

Mount GitHub repositories as virtual FUSE filesystems with instant bidirectional sync.

## Description

ZeusVolume is a CLI tool that allows you to mount any GitHub repository as a virtual filesystem using FUSE (Filesystem in Userspace). All file operations are proxied directly to the GitHub API in real-time, with zero local file caching. Changes made in the mounted filesystem are instantly synced back to GitHub.

## Features

- **Mount Operations**: Mount, unmount, and list active repository mounts
- **Real-time Sync**: All changes are instantly committed to GitHub
- **Bidirectional**: Read from and write to GitHub repositories seamlessly
- **Multiple Mounts**: Mount multiple repositories simultaneously at different paths
- **Authentication**: Support for public and private repositories with PAT or SSH keys
- **Zero Caching**: No local file caching - all operations go directly to GitHub API

## Requirements

- Node.js 18+ 
- TypeScript 5+
- FUSE support (libfuse)
- A supported operating system:
  - Linux (native FUSE support)
  - macOS (requires macFUSE)
  - Windows (requires Dokany)

## Installation

### From Source

```bash
# Clone the repository
git clone <repository-url>
cd zeusvolume

# Install dependencies
npm install

# Build the project
npm run build

# Install globally (optional)
npm install -g .
```

### From npm (coming soon)

```bash
npm install -g zeusvolume
```

## Usage

### Mount a Repository

Mount a GitHub repository to a local directory:

```bash
zeusvolume mount owner/repo /path/to/mount
```

With authentication:

```bash
zeusvolume mount owner/repo /path/to/mount --token ghp_your_token
```

With a custom commit message:

```bash
zeusvolume mount owner/repo /path/to/mount --message "Update from ZeusVolume"
```

Using a private key:

```bash
zeusvolume mount owner/repo /path/to/mount --key ~/.ssh/id_rsa
```

### Unmount a Repository

Unmount a mounted filesystem:

```bash
zeusvolume unmount /path/to/mount
```

### List Active Mounts

View all currently mounted repositories:

```bash
zeusvolume list
```

## Interactive Mode

Run without arguments for interactive prompts:

```bash
zeusvolume mount
```

You'll be prompted for:
- Repository (owner/repo format or GitHub URL)
- Mount path
- Authentication method (PAT, GitHub CLI, or skip)
- Default commit message

## Authentication

### Personal Access Token (PAT)

1. Create a GitHub Personal Access Token:
   - Go to GitHub Settings → Developer settings → Personal access tokens
   - Generate a new token with `repo` scope (for private repos)
   
2. Use the token:
   - Pass via `--token` flag: `zeusvolume mount owner/repo /path --token ghp_xxx`
   - Store securely when prompted during interactive mode

### GitHub CLI

If you have the GitHub CLI (`gh`) installed and authenticated:

```bash
zeusvolume mount owner/repo /path --auth gh
```

ZeusVolume will automatically use your existing `gh` authentication.

### SSH Keys

For SSH-based authentication:

```bash
zeusvolume mount owner/repo /path --key ~/.ssh/id_rsa
```

## Filesystem Operations

Once mounted, you can use standard filesystem operations:

```bash
# Navigate to mount point
cd /path/to/mount

# List files
ls -la

# Read a file
cat README.md

# Create a new file
echo "Hello World" > newfile.txt

# Edit a file
nano existing-file.txt

# Create a directory
mkdir new-directory

# Delete a file
rm file.txt

# Delete a directory
rmdir directory/
```

All changes are automatically committed to GitHub with the configured commit message.

## Configuration

### Global Configuration

ZeusVolume stores configuration in `~/.config/zeusvolume/config.json`:

```json
{
  "defaultBranch": "main",
  "commitMessage": "Update via ZeusVolume",
  "cacheTimeout": 5000,
  "authMethod": "token"
}
```

### Mount Records

Active mounts are tracked in `~/.config/zeusvolume/mounts/mounts.json`:

```json
{
  "mount-id": {
    "repo": "owner/repo",
    "mountPath": "/path/to/mount",
    "branch": "main",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "commitMessage": "Update via ZeusVolume"
  }
}
```

### Environment Variables

| Variable | Description |
|----------|-------------|
| `ZEUSVOLUME_TOKEN` | Default GitHub token |
| `ZEUSVOLUME_CONFIG_DIR` | Override config directory |
| `DEBUG` | Enable debug logging |

## Troubleshooting

### FUSE Not Available

**Error**: `ENODEV: Cannot mount, FUSE not available`

**Solution**:
- Linux: Install libfuse2 (`sudo apt-get install libfuse2`)
- macOS: Install [macFUSE](https://osxfuse.github.io/)
- Windows: Install [Dokany](https://dokan.dev/)

### Permission Denied

**Error**: `EPERM: Operation not permitted`

**Solution**:
- Ensure the mount directory exists and is empty
- Use `--force` flag if directory has contents
- Check FUSE permissions in `/etc/fuse.conf`

### Authentication Failed

**Error**: `401 Unauthorized`

**Solution**:
- Verify your Personal Access Token has correct scopes
- Ensure the token hasn't expired
- For private repos, authentication is required

### Repository Not Found

**Error**: `404 Not Found`

**Solution**:
- Verify repository exists and spelling is correct
- For private repos, ensure authentication is provided
- Check you have access to the repository

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    ZeusVolume CLI                    │
├─────────────────────────────────────────────────────┤
│  CLI Layer (Commander.js)                           │
│  ├── mount.ts    └── unmount.ts    └── list.ts      │
├─────────────────────────────────────────────────────┤
│  FUSE Layer (fuse-bindings)                         │
│  └── GitHubFS.ts (Filesystem implementation)        │
├─────────────────────────────────────────────────────┤
│  GitHub Layer (Octokit)                             │
│  ├── api.ts (REST API wrapper)                      │
│  └── auth.ts (Token/key management)                 │
├─────────────────────────────────────────────────────┤
│  Storage Layer                                      │
│  ├── Mount Manager (active mounts)                  │
│  └── Config Manager (settings)                      │
└─────────────────────────────────────────────────────┘
```

## API Reference

### Mount Command Options

| Option | Description |
|--------|-------------|
| `<github-repo>` | Repository in `owner/repo` format or full GitHub URL |
| `<mount-path>` | Local directory to mount the filesystem |
| `--token, -t` | GitHub Personal Access Token |
| `--key, -k` | Path to private key file |
| `--message, -m` | Default commit message for changes |
| `--port, -p` | Port for SSH proxy (default: 22) |

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Success |
| 1 | General error |
| 2 | Invalid arguments |
| 3 | Mount point in use |
| 4 | Authentication failed |
| 5 | Repository not found |

## Development

### Project Structure

```
zeusvolume/
├── src/
│   ├── cli/
│   │   ├── index.ts          # Main CLI entry
│   │   └── commands/
│   │       ├── mount.ts      # Mount command
│   │       ├── unmount.ts    # Unmount command
│   │       └── list.ts       # List mounts command
│   ├── fuse/
│   │   ├── github-fs.ts      # FUSE filesystem implementation
│   │   └── operations.ts     # File operations
│   ├── github/
│   │   ├── api.ts            # GitHub API wrapper
│   │   └── auth.ts           # Authentication management
│   └── utils/
│       ├── config.ts         # Configuration management
│       ├── logger.ts         # Logging utilities
│       └── mount-manager.ts  # Mount tracking
├── package.json
├── tsconfig.json
└── README.md
```

### Building

```bash
# Build TypeScript
npm run build

# Run in development mode
npm run dev

# Start from dist
npm start
```

### Testing

```bash
# Run tests
npm test
```

## Limitations

1. **Rate Limiting**: GitHub API rate limits apply (60 requests/hour for unauthenticated, 5000/hour for authenticated)
2. **Large Files**: Not recommended for files > 100MB (GitHub's file size limit)
3. **Binary Files**: Content is base64 encoded in API calls (some overhead)
4. **Concurrent Writes**: No conflict resolution for simultaneous edits
5. **Symbolic Links**: Not supported
6. **Hard Links**: Not supported

## Security Considerations

- Tokens are stored with 0600 permissions
- Private keys are never stored, only referenced
- No local caching of sensitive data
- All API calls use HTTPS

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

- Create an issue on GitHub
- Check the troubleshooting section above
- Review GitHub API documentation

## Changelog

### v1.0.0

- Initial release
- Mount/unmount/list commands
- FUSE filesystem implementation
- GitHub API integration
- Token and SSH key authentication
- Interactive prompts
- Configuration management
