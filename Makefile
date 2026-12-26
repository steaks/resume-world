# Your Google Cloud project ID goes in config.mk, which is not committed:
#   PROJECT := your-project-id
-include config.mk

REGION   := us-central1
SERVICE  := resume-world
REGISTRY := $(REGION)-docker.pkg.dev
# Tag images with the git commit, plus "-dirty" if tracked files have uncommitted changes.
TAG      := $(or $(shell git describe --always --dirty --exclude '*' 2>/dev/null),dev)
# Stops with a message if PROJECT is not set.
IMAGE     = $(REGISTRY)/$(or $(PROJECT),$(error Set PROJECT in config.mk))/$(SERVICE)/web:$(TAG)
PORT     ?= 8080

.DEFAULT_GOAL := help
.PHONY: help build run push deploy

help: ## List the commands
	@grep -hE '^[a-z]+:.*## ' $(MAKEFILE_LIST) | sed -E 's/:.*## /\t/' | expand -t 10

build: ## Build the image
	docker build --platform linux/amd64 -t $(IMAGE) .

run: build ## Build, then serve locally at http://localhost:8080
	docker run --rm -p 127.0.0.1:$(PORT):8080 $(IMAGE)

push: build ## Build, then push to Artifact Registry
	docker push $(IMAGE)

deploy: push ## Build, push, then deploy publicly to Cloud Run
	gcloud run deploy $(SERVICE) --image=$(IMAGE) --project=$(PROJECT) --region=$(REGION) \
		--allow-unauthenticated --memory=256Mi --max-instances=2
