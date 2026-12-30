"use client"

import { Button } from "@/components/ui/button"
import { Trophy, Sparkles } from "lucide-react"

interface WinnerModalProps {
  winner: "X" | "O"
  onNextRound: () => void
  onClose: () => void
}

export function WinnerModal({ winner, onNextRound, onClose }: WinnerModalProps) {
  const isX = winner === "X"
  
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-300"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
        {/* Decorative sparkles */}
        <div className="absolute -top-3 -left-3">
          <Sparkles className={`w-8 h-8 ${isX ? "text-cyan-400" : "text-rose-400"} animate-pulse`} />
        </div>
        <div className="absolute -top-3 -right-3">
          <Sparkles className={`w-8 h-8 ${isX ? "text-cyan-400" : "text-rose-400"} animate-pulse`} style={{ animationDelay: "0.5s" }} />
        </div>
        
        {/* Trophy icon */}
        <div className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-4 ${
          isX ? "bg-cyan-100" : "bg-rose-100"
        }`}>
          <Trophy className={`w-10 h-10 ${isX ? "text-cyan-500" : "text-rose-500"} animate-bounce`} />
        </div>
        
        {/* Congratulations text */}
        <h2 className="text-2xl font-bold text-center text-slate-800 mb-2">
          Congratulations!
        </h2>
        
        <p className="text-center text-slate-600 mb-2">
          The winner is
        </p>
        
        {/* Winner name */}
        <div className={`text-center text-5xl font-black mb-6 ${
          isX ? "text-cyan-500" : "text-rose-500"
        }`}>
          Player {winner}
        </div>
        
        {/* Action buttons */}
        <div className="flex gap-3">
          <Button
            onClick={onNextRound}
            className={`flex-1 font-semibold py-6 text-base text-white ${
              isX 
                ? "bg-cyan-500 hover:bg-cyan-600" 
                : "bg-rose-500 hover:bg-rose-600"
            }`}
          >
            Next Round
          </Button>
          <Button
            onClick={onClose}
            variant="outline"
            className="flex-1 border-2 border-slate-300 hover:bg-slate-100 font-semibold py-6 text-base text-slate-700"
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}
