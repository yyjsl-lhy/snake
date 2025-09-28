'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

// Game constants
const GRID_SIZE = 20;
const CELL_SIZE = 20;
const INITIAL_SPEED = 150;
const MIN_SPEED = 50;
const SPEED_INCREMENT = 5;

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type Position = { x: number; y: number };
type GameStatus = 'IDLE' | 'RUNNING' | 'PAUSED' | 'GAME_OVER';

export default function SnakeGame() {
  // Game state
  const [snake, setSnake] = useState<Position[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Position>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [gameStatus, setGameStatus] = useState<GameStatus>('IDLE');
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  const [highScore, setHighScore] = useState(0);
  
  const directionRef = useRef(direction);
  const gameStatusRef = useRef(gameStatus);

  // Generate random food position
  const generateFood = useCallback((): Position => {
    const newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE)
    };

    // Make sure food doesn't appear on snake
    const isOnSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    if (isOnSnake) {
      return generateFood();
    }

    return newFood;
  }, [snake]);

  // Initialize game
  const initGame = useCallback(() => {
    setSnake([{ x: 10, y: 10 }]);
    setFood(generateFood());
    setDirection('RIGHT');
    directionRef.current = 'RIGHT';
    setGameStatus('RUNNING');
    gameStatusRef.current = 'RUNNING';
    setScore(0);
    setSpeed(INITIAL_SPEED);
  }, [generateFood]);

  // Handle keyboard controls (WASD and arrow keys)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameStatusRef.current === 'GAME_OVER' && e.key === ' ') {
        initGame();
        return;
      }

      if (e.key === 'p' || e.key === 'P') {
        setGameStatus(prev => {
          const newStatus = prev === 'RUNNING' ? 'PAUSED' : 'RUNNING';
          gameStatusRef.current = newStatus;
          return newStatus;
        });
        return;
      }

      if (gameStatusRef.current !== 'RUNNING') return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (directionRef.current !== 'DOWN') {
            setDirection('UP');
            directionRef.current = 'UP';
          }
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (directionRef.current !== 'UP') {
            setDirection('DOWN');
            directionRef.current = 'DOWN';
          }
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (directionRef.current !== 'RIGHT') {
            setDirection('LEFT');
            directionRef.current = 'LEFT';
          }
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (directionRef.current !== 'LEFT') {
            setDirection('RIGHT');
            directionRef.current = 'RIGHT';
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [initGame]);

  // Game loop
  useEffect(() => {
    if (gameStatus !== 'RUNNING') return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = { ...prevSnake[0] };

        // Move head based on direction
        switch (directionRef.current) {
          case 'UP':
            head.y -= 1;
            break;
          case 'DOWN':
            head.y += 1;
            break;
          case 'LEFT':
            head.x -= 1;
            break;
          case 'RIGHT':
            head.x += 1;
            break;
        }

        // Check wall collision
        if (
          head.x < 0 || 
          head.x >= GRID_SIZE || 
          head.y < 0 || 
          head.y >= GRID_SIZE
        ) {
          setGameStatus('GAME_OVER');
          gameStatusRef.current = 'GAME_OVER';
          if (score > highScore) {
            setHighScore(score);
            localStorage.setItem('snakeHighScore', score.toString());
          }
          return prevSnake;
        }

        // Check self collision
        if (prevSnake.some((segment, index) => index !== 0 && segment.x === head.x && segment.y === head.y)) {
          setGameStatus('GAME_OVER');
          gameStatusRef.current = 'GAME_OVER';
          if (score > highScore) {
            setHighScore(score);
            localStorage.setItem('snakeHighScore', score.toString());
          }
          return prevSnake;
        }

        const newSnake = [head, ...prevSnake];

        // Check food collision
        if (head.x === food.x && head.y === food.y) {
          // Food eaten, grow snake and generate new food
          setFood(generateFood());
          setScore(prev => prev + 10);

          // Increase speed as score increases, but with a minimum
          if (speed > MIN_SPEED) {
            setSpeed(prev => Math.max(MIN_SPEED, prev - SPEED_INCREMENT));
          }
        } else {
          // Remove tail if no food was eaten
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const gameInterval = setInterval(moveSnake, speed);
    return () => clearInterval(gameInterval);
  }, [gameStatus, food, generateFood, speed, score, highScore]);

  // Load high score from localStorage on mount
  useEffect(() => {
    const savedHighScore = localStorage.getItem('snakeHighScore');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore, 10));
    }
  }, []);

  // Render game grid
  const renderGrid = () => {
    const grid = [];
    
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const isSnake = snake.some(segment => segment.x === x && segment.y === y);
        const isHead = snake[0] && snake[0].x === x && snake[0].y === y;
        const isFood = food.x === x && food.y === y;
        
        let cellClass = `w-5 h-5 border border-gray-800 `;
        
        if (isHead) {
          cellClass += 'bg-green-500 ';
        } else if (isSnake) {
          cellClass += 'bg-green-400 ';
        } else if (isFood) {
          cellClass += 'bg-red-500 rounded-full ';
        } else {
          cellClass += 'bg-gray-900 ';
        }
        
        grid.push(
          <div 
            key={`${x}-${y}`} 
            className={cellClass}
            style={{
              gridColumn: x + 1,
              gridRow: y + 1,
            }}
          />
        );
      }
    }
    
    return grid;
  };

  // Mobile controls
  const handleDirectionChange = (newDirection: Direction) => {
    if (gameStatus !== 'RUNNING') return;
    
    // Prevent 180-degree turns
    if (
      (newDirection === 'UP' && directionRef.current !== 'DOWN') ||
      (newDirection === 'DOWN' && directionRef.current !== 'UP') ||
      (newDirection === 'LEFT' && directionRef.current !== 'RIGHT') ||
      (newDirection === 'RIGHT' && directionRef.current !== 'LEFT')
    ) {
      setDirection(newDirection);
      directionRef.current = newDirection;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white flex flex-col items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <h1 className="text-4xl md:text-5xl font-bold text-center mb-2 text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-500">
          Snake Game
        </h1>
        
        <div className="flex flex-col md:flex-row items-center justify-between mb-6 gap-4">
          <div className="flex gap-6">
            <div className="text-xl">
              <span className="text-gray-400">Score: </span>
              <span className="font-bold text-green-400">{score}</span>
            </div>
            <div className="text-xl">
              <span className="text-gray-400">High Score: </span>
              <span className="font-bold text-yellow-400">{highScore}</span>
            </div>
          </div>
          
          <div className="flex gap-3">
            {gameStatus === 'IDLE' || gameStatus === 'GAME_OVER' ? (
              <button
                onClick={initGame}
                className="px-6 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold rounded-lg shadow-lg hover:from-green-600 hover:to-emerald-700 transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50"
              >
                {gameStatus === 'GAME_OVER' ? 'Play Again' : 'Start Game'}
              </button>
            ) : (
              <button
                onClick={() => {
                  setGameStatus(prev => {
                    const newStatus = prev === 'RUNNING' ? 'PAUSED' : 'RUNNING';
                    gameStatusRef.current = newStatus;
                    return newStatus;
                  });
                }}
                className="px-6 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold rounded-lg shadow-lg hover:from-blue-600 hover:to-indigo-700 transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
              >
                {gameStatus === 'PAUSED' ? 'Resume' : 'Pause'}
              </button>
            )}
          </div>
        </div>

        {/* Game board */}
        <div className="flex flex-col items-center">
          <div 
            className="grid gap-0 border-4 border-gray-700 rounded-lg overflow-hidden shadow-2xl"
            style={{
              gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              width: GRID_SIZE * CELL_SIZE,
              height: GRID_SIZE * CELL_SIZE,
            }}
          >
            {renderGrid()}
          </div>

          {/* Game status overlay */}
          {(gameStatus === 'IDLE' || gameStatus === 'PAUSED' || gameStatus === 'GAME_OVER') && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-70 rounded-lg">
              <div className="text-center p-8 bg-gray-800 bg-opacity-90 rounded-xl max-w-md">
                {gameStatus === 'IDLE' && (
                  <>
                    <h2 className="text-3xl font-bold mb-4 text-green-400">Ready to Play?</h2>
                    <p className="mb-4 text-gray-200">
                      Use <span className="font-bold text-yellow-300">Arrow Keys</span> or{' '}
                      <span className="font-bold text-yellow-300">WASD</span> to control the snake.
                    </p>
                    <p className="mb-6 text-gray-300">
                      Eat the <span className="text-red-400">red food</span> to grow and earn points!
                    </p>
                    <button
                      onClick={initGame}
                      className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold text-lg rounded-lg shadow-lg hover:from-green-600 hover:to-emerald-700 transition-all transform hover:scale-105"
                    >
                      Start Game
                    </button>
                  </>
                )}
                
                {gameStatus === 'PAUSED' && (
                  <>
                    <h2 className="text-3xl font-bold mb-6 text-yellow-400">Game Paused</h2>
                    <button
                      onClick={() => {
                        setGameStatus('RUNNING');
                        gameStatusRef.current = 'RUNNING';
                      }}
                      className="px-8 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold text-lg rounded-lg shadow-lg hover:from-blue-600 hover:to-indigo-700 transition-all transform hover:scale-105"
                    >
                      Resume Game
                    </button>
                  </>
                )}
                
                {gameStatus === 'GAME_OVER' && (
                  <>
                    <h2 className="text-3xl font-bold mb-2 text-red-500">Game Over!</h2>
                    <p className="text-xl mb-6">Your score: <span className="font-bold text-green-400">{score}</span></p>
                    <button
                      onClick={initGame}
                      className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold text-lg rounded-lg shadow-lg hover:from-green-600 hover:to-emerald-700 transition-all transform hover:scale-105"
                    >
                      Play Again
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Mobile controls */}
        <div className="mt-8 md:hidden">
          <div className="grid grid-cols-3 gap-3 max-w-[300px] mx-auto">
            <div></div>
            <button
              onClick={() => handleDirectionChange('UP')}
              className="p-4 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 active:bg-gray-600 transition-colors"
              aria-label="Move up"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
            </button>
            <div></div>
            
            <button
              onClick={() => handleDirectionChange('LEFT')}
              className="p-4 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 active:bg-gray-600 transition-colors"
              aria-label="Move left"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            
            <button
              onClick={() => handleDirectionChange('DOWN')}
              className="p-4 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 active:bg-gray-600 transition-colors"
              aria-label="Move down"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            <button
              onClick={() => handleDirectionChange('RIGHT')}
              className="p-4 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 active:bg-gray-600 transition-colors"
              aria-label="Move right"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>

        {/* Game instructions */}
        <div className="mt-8 text-center text-gray-400">
          <p className="mb-2">
            <span className="hidden md:inline">Use </span>
            <span className="font-bold text-yellow-300">Arrow Keys</span> or{' '}
            <span className="font-bold text-yellow-300">WASD</span> to control the snake
          </p>
          <p>Press <span className="font-bold text-yellow-300">P</span> to pause/resume • Press{' '}
          <span className="font-bold text-yellow-300">Space</span> to restart after game over</p>
        </div>
      </div>
    </div>
  );
}