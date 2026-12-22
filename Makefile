# Publish all site content to the Payload instance (theme CSS, fonts,
# site.yml, pages/media/structure). Per-site credentials live in
# sites/<site>/.env (PAYLOAD_BASE_URL, PAYLOAD_API_KEY) — never commit
# real .env files. Usage: make publish [SITE=w1t.org] [THEME=arr|wit]

# SITE unset → `make publish` pushes every site in SITES, one sub-make
# each (so each site gets its own sites/<site>/.env + site.mk).
# `make publish SITE=x` (or sync/theme/site) still targets one site.
SITES ?= w1t.org w1s.org witsolutions.de witconsult.de manni.info vk.witsolutions.de
-include sites/$(SITE)/.env
-include sites/$(SITE)/site.mk
export PAYLOAD_BASE_URL PAYLOAD_API_KEY

CONTENT_ROOT ?= P:/clients/seo-wit
CONTENT_REPO ?= $(CONTENT_ROOT)/$(SITE)
THEME ?= wit
BITI_DIR ?= biti
CSS_DIR ?= $(BITI_DIR)/tokens/build/css
FONT_DIR ?= $(if $(filter manni.info,$(SITE)),$(CONTENT_REPO)/assets/fonts,$(CONTENT_ROOT)/assets/fonts)

PT := python -m wit_pytools.payloadtools

# Token and shell sources that produce the pushed theme CSS.
BITI_PUBLISH_INPUTS := \
	$(BITI_DIR)/tokens/biti-tokens.resolver.json \
	$(BITI_DIR)/tokens/src \
	$(BITI_DIR)/tokens/shell.css
BITI_PREFLIGHT_ARGS := $(foreach path,$(BITI_PUBLISH_INPUTS),--extra-root $(path))

# Paths baked into the image — changes here need a rebuild + redeploy,
# they do not go live via `publish`.
IMAGE_PATHS := src next.config.ts package.json package-lock.json Dockerfile
IMAGE_DIRTY := $(shell git status --porcelain $(IMAGE_PATHS))

# $(call font_arg,Family,glob) -> --font arg when the glob matches.
# All matched files of the family are uploaded; weight/style are
# inferred from filenames (google-webfonts-helper naming).
font_arg = $(if $(wildcard $(FONT_DIR)/$(2)),--font "$(1)=$(FONT_DIR)/$(2)")

FONT_ARGS_arr := \
	$(call font_arg,Open Sans,open-sans-*.woff2) \
	$(call font_arg,Gentium Book Basic,gentium-book-basic-*.woff2)
FONT_VARS_arr := \
	--font-var "typography-typeface-change-font-here-body=Open Sans" \
	--font-var "typography-typeface-change-font-here-display=Gentium Book Basic" \
	--font-var "typography-typeface-change-font-here-heading=Gentium Book Basic"

FONT_ARGS_plex := \
	$(call font_arg,IBM Plex Sans,ibm-plex-sans-*.woff2) \
	$(call font_arg,IBM Plex Serif,ibm-plex-serif-*.woff2) \
	$(call font_arg,Outfit,outfit-v*.woff2)
FONT_ARGS_wit := $(FONT_ARGS_plex)
FONT_ARGS_manni := $(FONT_ARGS_plex)
FONT_ARGS := $(FONT_ARGS_$(THEME)) $(FONT_VARS_$(THEME))

.PHONY: publish publish-site publish-local dev dev-sync dev-local hooks vale preflight tokens theme site sync biti-ports biti-port

publish:
ifeq ($(SITE),)
	@for s in $(SITES); do \
		$(MAKE) --no-print-directory publish-site SITE=$$s || exit 1; \
	done
else
	@$(MAKE) --no-print-directory publish-site SITE=$(SITE)
endif

publish-site: preflight tokens biti-ports theme site sync
	$(info NOTE [$(SITE)]: pages and structures are pushed as drafts - publish them in the Payload admin to go live.)
ifneq ($(IMAGE_DIRTY),)
	$(info NOTE: image files changed ($(IMAGE_PATHS)) - rebuild and redeploy the image; push does not ship code changes. See CHANGELOG.md.)
endif

preflight:
	$(PT) preflight --repo $(CONTENT_REPO) $(BITI_PREFLIGHT_ARGS)

tokens: preflight
	npm --prefix $(BITI_DIR)/tokens run preview

theme: tokens
	$(PT) theme --css-light $(CSS_DIR)/$(THEME)-light.css --css-dark $(CSS_DIR)/$(THEME)-dark.css $(FONT_ARGS)

site: preflight
	$(PT) site --repo $(CONTENT_REPO)

sync: preflight
	$(PT) sync --repo $(CONTENT_REPO)

# Warn when a component ported from the biti submodule has drifted
# (manifest: scripts/biti-ports.json). `make biti-port` re-applies the
# recorded transforms — verify with tsc + eslint afterwards.
biti-ports:
	python scripts/check_biti_ports.py

biti-port:
	python scripts/check_biti_ports.py --apply

# Dev server on the test vhost (devansible): copies the working tree —
# feature branches and uncommitted changes included — runs migrations,
# integration tests and the production-image smoke test, then serves the
# dev site on the LAN (http://devansible.wit:3000) with demo content.
dev:
	bash ./scripts/test-vhost.sh
	@echo "dev site: http://devansible.wit:3000"

# Fast iteration: sync the working tree onto the running dev site's
# bind-mounted checkout — next dev hot-reloads, no image build, no
# pipeline. Requires a running dev site (make dev once first). Use
# `make dev-sync restart=1` after dependency/config changes; rerun the
# full `make dev` for schema, token or content changes.
dev-sync:
	bash ./scripts/dev-sync.sh $(if $(restart),--restart,)

# Legacy local dev server (hot reload) on localhost:3000 — docker compose
# when Docker is installed, else a local PostgreSQL + next dev.
dev-local:
	powershell -NoProfile -ExecutionPolicy Bypass -File scripts/dev.ps1

# Install the versioned pre-commit secret-scan hook into .git/hooks.
hooks:
	bash ./scripts/install-hooks.sh

# Lint the English documentation sources with the pinned Vale binary.
vale:
	bash ./scripts/vale-lint.sh

# Same push pipeline against the local stack. localhost, not 127.0.0.1:
# another process (e.g. an IDE preview) may squat the v4 loopback while
# next dev binds [::1]. Site .env credentials are ignored deliberately —
# origin filter keeps only command-line/environment overrides, so a
# `publish-local SITE=x` can never push to production by accident.
publish-local: export PAYLOAD_BASE_URL := $(if $(filter command line environment,$(origin PAYLOAD_BASE_URL)),$(PAYLOAD_BASE_URL),http://localhost:3000)
publish-local: export PAYLOAD_API_KEY := $(if $(filter command line environment,$(origin PAYLOAD_API_KEY)),$(PAYLOAD_API_KEY),local-dev-api-key-placeholder)
publish-local: theme site sync
	$(info published to $(PAYLOAD_BASE_URL))

# Push the mockup demo site (all templates/elements) to the local stack.
demo: CONTENT_REPO := P:/clients/seo-wit/@demo
demo: publish-local
