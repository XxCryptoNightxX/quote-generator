# Quote Generator

A React and Vite project that builds on the original MicroApp quote exercise.

```sh
npm ci
npm start
```

Open [the app](http://127.0.0.1:3000/). Each press of **Add quote** requests a Ron Swanson quote. If the live API cannot respond, the app uses its original local collection and labels the source.

Use **Save** to mark favorites and **Copy current quote** to copy the displayed text. The app preserves history created by the earlier preview on the same browser origin. **Clear history** removes regular entries after confirmation and keeps favorites.

Run `npm test` for quote parsing and API response checks. Run `npm run build` for the production files in `dist/`.
