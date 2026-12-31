# Rebuilding the Windows 11 x64 pilot

[Operator instructions](README.md) · [Scope of testing](TESTING.md)

This repository contains the sources used for the Windows Mainnet installer. The program files in [setup/windows](setup/windows) are the tested sources. The builder selects the Mainnet service only. No MyKAI binary, private lab utilities, wallet or Indexer service is distributed.

## Inputs

Use a clean checkout with LF line endings. The reference rebuild used Go 1.27.5, Python 3.13.5 and Node.js 24.24.0 on a macOS build host. Select native tools for your build host. The output targets Windows amd64. The build does not sign or install it.

Set `ASSETS` to an absolute folder containing the following files. Obtain upstream files from their publishers and check them before building. [Upstream pins](release/upstream.json), [runtime checks](tools/build_osp.py) and [the builder](tools/build_mainnet.py) specify required SHA-256 digests.

| File | Source |
| --- | --- |
| `rusty-kaspa-v2.3.0-win64.zip` | [Rusty Kaspa v2.3.0](https://github.com/kaspanet/rusty-kaspa/releases/tag/v2.3.0) |
| `kaspa-license` | Save the original [Kaspa license](https://github.com/kaspanet/rusty-kaspa/blob/2607c4629fe3eddad4e957247c6955358fc96e04/LICENSE) bytes with this filename. |
| `node-v24.24.0-win-x64.zip` | [Node.js v24.24.0](https://nodejs.org/dist/v24.24.0/) |
| `kcc20-indexer-0.2.2.zip` | [Token Depot v0.2.2 release asset](https://github.com/token-depot/kcc20-indexer/releases/tag/v0.2.2). Only the RPC reader, SDK files and applicable notices are extracted. |

The remaining inputs are the Go toolchain and `golang.org/x/sys v0.38.0` from [go.mod](setup/windows/go.mod) and [go.sum](setup/windows/go.sum). Use a single GOPATH and its default module cache. Before the offline build, populate that cache with the pinned dependency.

```sh
export GOROOT="$(go env GOROOT)"
export GOPATH="$(go env GOPATH)"
(cd setup/windows && go mod download golang.org/x/sys && go mod verify)
```

## Test, build and package

Use two separate, empty, absolute directories for `TMPDIR` and `TD_BUILD_OUTPUT`. Set them and `ASSETS` before running these commands from the repository root. Use a mounted build volume for scratch, cache and output. The build disables Go downloads. It refuses to replace existing outputs.

```sh
set -eu
: "${ASSETS:?Set ASSETS}" "${TMPDIR:?Set TMPDIR}" "${TD_BUILD_OUTPUT:?Set TD_BUILD_OUTPUT}"
export GOPROXY=off GOTOOLCHAIN=local GOCACHE="$TMPDIR/gocache"
node --test tests/*.test.cjs
(cd setup/windows && go test -mod=readonly ./host)
python3 -IB tools/build_mainnet.py "$ASSETS"
python3 -IB tools/bundle_mainnet.py "$TD_BUILD_OUTPUT" a569a7dbc90cb4efaaf5f7221bffb6d1986a2fca23a40676c562267a05a0eaf6
```

The builder runs Go vet on the Windows host and launcher. The bundle step checks the exact pilot EXE hash, packages the illustrated instructions and six upstream notices, and reads back every entry. Check the resulting ZIP against the digest in the [guide](README.md). If a digest differs, investigate before distributing the result.

The executable retains its original “Private test build” notice so operators can verify the same tested bytes. The public ZIP contains revised instructions. Third-party terms are included under `notices/` in the ZIP. This repository includes no separate license grant for the installer source.
