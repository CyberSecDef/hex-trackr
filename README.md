# Hex Match

A puzzle game where you match colored hexagonal tiles on a hexagonal grid. Match 3 or more adjacent tiles of the same color to clear them and score points!

## Features

- **Hexagonal Grid**: Play on a unique hex-based board with 61 cells
- **Color Matching**: Match 3+ adjacent tiles of the same color to clear them
- **Combo System**: Chain matches for bonus points
- **Queue System**: See upcoming tiles and plan your moves
- **Auto-Spawn**: Random tiles appear every 10 seconds to keep the pressure on
- **Light/Dark Mode**: Toggle between light and dark themes
- **Responsive Design**: Plays great on desktop, tablet, and mobile devices
- **Smooth Animations**: Satisfying explosion effects when tiles are cleared

## How to Play

1. **Place Tiles**: Click any empty hex to place the next tile from your queue
2. **Match Colors**: Get 3 or more touching tiles of the same color to clear them
3. **Score Points**: 
   - Base: 10 points per tile cleared
   - Combo Bonus: Extra points for clearing multiple groups in one turn
4. **Manage Space**: A random tile spawns every 10 seconds
5. **Game Over**: The round ends when there are no empty spaces left

## Controls

- **Click/Tap**: Place a tile on the board
- **New Round**: Start a fresh game
- **? Button**: View instructions
- **☀️/🌙 Button**: Toggle light/dark mode

## Scoring

- **10 points** per tile cleared
- **Combo multiplier** for multiple matches in sequence
- Higher combos = more bonus points!

## Files

- `index.html` - Main HTML structure
- `styles.css` - All styling and responsive design
- `script.js` - Game logic and animations

## Technologies

- Pure HTML5, CSS3, and JavaScript (no frameworks required)
- Canvas API for hexagonal grid rendering
- CSS variables for theming
- LocalStorage for theme persistence

## Getting Started

Simply open `index.html` in any modern web browser. No build process or dependencies needed!

```bash
# Clone or download the files
# Then open in your browser
open index.html
```

## Browser Support

Works in all modern browsers that support:
- ES6 JavaScript
- Canvas API
- CSS Grid and Flexbox
- CSS Custom Properties (variables)

## Tips & Strategy

- Plan ahead by checking the queue
- Try to set up cascading matches for combo bonuses
- Keep the center of the board clear when possible
- Watch the timer - a new random tile spawns every 10 seconds!
- Go for big matches over small ones

## Credits

Created as a hexagonal puzzle game experiment. Enjoy!

## License

Feel free to use and modify as you like!
