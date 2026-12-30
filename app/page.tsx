"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { RotateCcw } from "lucide-react"
import { Confetti } from "@/components/confetti"
import { WinnerModal } from "@/components/winner-modal"

type Player = "X" | "O" | null
type Board = Player[]

const WINNING_COMBINATIONS = [
  [0, 1, 2], // top row
  [3, 4, 5], // middle row
  [6, 7, 8], // bottom row
  [0, 3, 6], // left column
  [1, 4, 7], // middle column
  [2, 5, 8], // right column
  [0, 4, 8], // diagonal top-left to bottom-right
  [2, 4, 6], // diagonal top-right to bottom-left
]

export default function TicTacToe() {
  const [board, setBoard] = useState<Board>(Array(9).fill(null))
  const [currentPlayer, setCurrentPlayer] = useState<"X" | "O">("X")
  const [winner, setWinner] = useState<Player>(null)
  const [winningCells, setWinningCells] = useState<number[]>([])
  const [isDraw, setIsDraw] = useState(false)
  const [scores, setScores] = useState({ X: 0, O: 0 })
  const [mounted, setMounted] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)

  // Load scores from localStorage on mount
  useEffect(() => {
    setMounted(true)
    const savedScores = localStorage.getItem("tictactoe-scores")
    if (savedScores) {
      setScores(JSON.parse(savedScores))
    }
  }, [])

  // Save scores to localStorage whenever they change
  useEffect(() => {
    if (mounted) {
      localStorage.setItem("tictactoe-scores", JSON.stringify(scores))
    }
  }, [scores, mounted])

  const checkWinner = useCallback((currentBoard: Board): { winner: Player; cells: number[] } | null => {
    for (const combination of WINNING_COMBINATIONS) {
      const [a, b, c] = combination
      if (currentBoard[a] && currentBoard[a] === currentBoard[b] && currentBoard[a] === currentBoard[c]) {
        return { winner: currentBoard[a], cells: combination }
      }
    }
    return null
  }, [])

  const handleCellClick = (index: number) => {
    if (board[index] || winner || isDraw) return

    const newBoard = [...board]
    newBoard[index] = currentPlayer
    setBoard(newBoard)

    const result = checkWinner(newBoard)
    if (result) {
      setWinner(result.winner)
      setWinningCells(result.cells)
      if (result.winner) {
        setScores((prev) => ({
          ...prev,
          [result.winner as "X" | "O"]: prev[result.winner as "X" | "O"] + 1,
        }))
        // Trigger celebration effects
        setShowConfetti(true)
        setTimeout(() => setShowModal(true), 300)
      }
    } else if (newBoard.every((cell) => cell !== null)) {
      setIsDraw(true)
    } else {
      setCurrentPlayer(currentPlayer === "X" ? "O" : "X")
    }
  }

  const resetBoard = () => {
    setBoard(Array(9).fill(null))
    setCurrentPlayer("X")
    setWinner(null)
    setWinningCells([])
    setIsDraw(false)
    setShowModal(false)
    setShowConfetti(false)
  }

  const fullReset = () => {
    resetBoard()
    setScores({ X: 0, O: 0 })
    localStorage.removeItem("tictactoe-scores")
  }

  const getStatusMessage = () => {
    if (winner) return `Player ${winner} Wins!`
    if (isDraw) return "It's a Draw!"
    return `Player ${currentPlayer}'s Turn`
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      {/* Celebration Effects */}
      <Confetti isActive={showConfetti} />
      {showModal && winner && (
        <WinnerModal
          winner={winner}
          onNextRound={resetBoard}
          onClose={() => setShowModal(false)}
        />
      )}
      
      <Card className="w-full max-w-md shadow-xl border-0 bg-white/80 backdrop-blur-sm">
        <CardContent className="p-6 md:p-8">
          {/* Title */}
          <h1 className="text-3xl md:text-4xl font-bold text-center mb-6 text-slate-800 tracking-tight">
            Tic-Tac-Toe
          </h1>

          {/* Score Tracker */}
          <div className="flex justify-center gap-8 mb-6">
            <div className="text-center">
              <div className="text-sm font-medium text-slate-500 uppercase tracking-wide">Player X</div>
              <div className="text-3xl font-bold text-cyan-500">{mounted ? scores.X : 0}</div>
            </div>
            <div className="w-px bg-slate-200" />
            <div className="text-center">
              <div className="text-sm font-medium text-slate-500 uppercase tracking-wide">Player O</div>
              <div className="text-3xl font-bold text-rose-500">{mounted ? scores.O : 0}</div>
            </div>
          </div>

          {/* Turn Indicator / Status */}
          <div
            className={`text-center mb-6 py-3 px-4 rounded-lg font-semibold text-lg transition-all duration-300 ${
              winner
                ? winner === "X"
                  ? "bg-cyan-100 text-cyan-700"
                  : "bg-rose-100 text-rose-700"
                : isDraw
                  ? "bg-amber-100 text-amber-700"
                  : currentPlayer === "X"
                    ? "bg-cyan-50 text-cyan-600"
                    : "bg-rose-50 text-rose-600"
            }`}
          >
            {getStatusMessage()}
          </div>

          {/* Game Board */}
          <div className="grid grid-cols-3 gap-2 mb-6 aspect-square">
            {board.map((cell, index) => (
              <button
                key={index}
                onClick={() => handleCellClick(index)}
                disabled={!!cell || !!winner || isDraw}
                className={`
                  aspect-square rounded-lg text-4xl md:text-5xl font-bold
                  transition-all duration-200 ease-out
                  ${
                    winningCells.includes(index)
                      ? cell === "X"
                        ? "bg-cyan-500 text-white scale-105 shadow-lg shadow-cyan-200"
                        : "bg-rose-500 text-white scale-105 shadow-lg shadow-rose-200"
                      : cell
                        ? "bg-slate-100 cursor-default"
                        : "bg-slate-100 hover:bg-slate-200 hover:scale-102 cursor-pointer"
                  }
                  ${!cell && !winner && !isDraw ? "active:scale-95" : ""}
                `}
              >
                {cell && (
                  <span
                    className={`
                      inline-block animate-in zoom-in-50 duration-200
                      ${winningCells.includes(index) ? "text-white" : cell === "X" ? "text-cyan-500" : "text-rose-500"}
                    `}
                  >
                    {cell}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            {(winner || isDraw) && (
              <Button
                onClick={resetBoard}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-6 text-base"
              >
                Next Round
              </Button>
            )}
            <Button
              onClick={fullReset}
              variant="outline"
              className={`${winner || isDraw ? "flex-1" : "w-full"} border-2 border-slate-300 hover:bg-slate-100 font-semibold py-6 text-base text-slate-700`}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset All
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
