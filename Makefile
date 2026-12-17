publish:
	npm publish --dry-run

link:
	npm link

install:
	npm ci

make lint:
	npx eslint .

fix:
	npx eslint --fix .