// B1373: one Node major everywhere. Fails when the running Node, package.json engines or the Dockerfile drift from .nvmrc.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const major=read('.nvmrc').trim();

test('.nvmrc holds a bare major version',()=>assert.match(major,/^\d+$/));
test('the running Node is the .nvmrc major (nvm use)',()=>assert.equal(process.versions.node.split('.')[0],major));
test('package.json engines pin the same major',()=>assert.equal(JSON.parse(read('package.json')).engines?.node,major+'.x'));
test('the production image uses the same major',()=>assert.match(read('deploy/Dockerfile'),new RegExp('^FROM node:'+major+'-alpine$','m')));
test('releases pull the base image',()=>assert.match(read('deploy/release.sh'),/docker build --pull /));
