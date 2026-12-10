import { createApp } from "../src/app.js";
import { createStore } from "../src/store.js";
export const makeApp = (db, options) => createApp(createStore(db), options);
import { createSite } from "../src/site.js";
export const makeSite = (db, options) => createSite(db, options);
