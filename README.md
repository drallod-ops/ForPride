# ForPride

Duel à l'épée en 3D pour mobile, jouable seul ou à deux à distance.

- Le site publié : `index.html` et `view.js` (GitHub Pages). Ne pas les modifier à la main.
- Les sources sont dans `src/`. Pour reconstruire : `npm install` puis `python3 build.py`.
- La 3D utilise three.js (licence MIT).
- Le mode à deux passe par Firebase Realtime Database. L'adresse de la base est dans `src/page.html`.

Règles de la base Firebase :

```json
{
  "rules": {
    "duels": {
      "$code": {
        ".read": "$code.length === 6",
        ".write": "$code.length === 6"
      }
    }
  }
}
```
