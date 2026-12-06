import {defineConfig} from '@playwright/test';
import {mkdtempSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
export default defineConfig({testDir:'./tests/browser',workers:1,use:{baseURL:'http://127.0.0.1:4273',channel:process.env.BROWSER_CHANNEL||undefined},webServer:{command:'node server/index.js',url:'http://127.0.0.1:4273',env:{PORT:'4273',HOST:'127.0.0.1',DATABASE_URL:'',DATA_DIR:mkdtempSync(join(tmpdir(),'quotedesk-e2e-'))},reuseExistingServer:false}});
