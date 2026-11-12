import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isGoogleAuthConfigured} from '../lib/auth-config.ts';
test('Google sign-in is disabled for missing, partial or whitespace configuration',()=>{
 assert.equal(isGoogleAuthConfigured({}),false);
 assert.equal(isGoogleAuthConfigured({AUTH_SECRET:'test'}),false);
 assert.equal(isGoogleAuthConfigured({AUTH_SECRET:'test',AUTH_GOOGLE_ID:'id'}),false);
 assert.equal(isGoogleAuthConfigured({AUTH_SECRET:'test',AUTH_GOOGLE_ID:'id',AUTH_GOOGLE_SECRET:'  '}),false);
 assert.equal(isGoogleAuthConfigured({AUTH_SECRET:'test',AUTH_GOOGLE_ID:'id',AUTH_GOOGLE_SECRET:'secret'}),true);
});
