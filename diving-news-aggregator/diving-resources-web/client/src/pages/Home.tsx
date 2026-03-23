import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, Droplets, Sun, Beaker } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
      <div className="max-w-4xl w-full text-center space-y-8">
        <div className="space-y-4">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-slate-900">
            Diving Resources Hub
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Select a design concept below to preview the website style.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          {/* Deep Ocean Card */}
          <Link href="/concept/deep">
            <div className="group relative overflow-hidden rounded-2xl bg-[#0a192f] p-8 text-left transition-all hover:-translate-y-2 hover:shadow-2xl cursor-pointer h-full border border-slate-200 hover:border-[#64ffda]">
              <div className="absolute inset-0 bg-gradient-to-br from-[#0a192f] to-[#112240]"></div>
              <div className="relative z-10 flex flex-col h-full">
                <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-[#64ffda]/10 text-[#64ffda]">
                  <Droplets className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2 font-['Oswald'] tracking-wide">Deep Ocean</h3>
                <p className="text-slate-400 mb-8 flex-grow text-sm leading-relaxed">
                  Immersive, mysterious, and premium. Uses dark modes, glassmorphism, and fluid animations.
                </p>
                <div className="flex items-center text-[#64ffda] text-sm font-bold tracking-wider group-hover:gap-2 transition-all">
                  PREVIEW <ArrowRight className="ml-2 h-4 w-4" />
                </div>
              </div>
            </div>
          </Link>

          {/* Tropical Vibrant Card */}
          <Link href="/concept/tropical">
            <div className="group relative overflow-hidden rounded-2xl bg-[#FFF9F0] p-8 text-left transition-all hover:-translate-y-2 hover:shadow-2xl cursor-pointer h-full border-4 border-transparent hover:border-[#000033]">
              <div className="relative z-10 flex flex-col h-full">
                <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD700] text-[#000033] border-2 border-[#000033] shadow-[4px_4px_0px_#000033]">
                  <Sun className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-black text-[#000033] mb-2 font-['Syne']">Tropical Pop</h3>
                <p className="text-[#000033]/70 mb-8 flex-grow text-sm font-medium leading-relaxed">
                  High energy, bold colors, and neo-brutalist borders. Fun, social, and exciting.
                </p>
                <div className="flex items-center text-[#FF69B4] text-sm font-black uppercase group-hover:gap-2 transition-all">
                  Let's Go <ArrowRight className="ml-2 h-4 w-4" />
                </div>
              </div>
            </div>
          </Link>

          {/* Scientific Expedition Card */}
          <Link href="/concept/scientific">
            <div className="group relative overflow-hidden rounded-none bg-white p-8 text-left transition-all hover:-translate-y-2 hover:shadow-xl cursor-pointer h-full border border-gray-200 hover:border-[#008080]">
              <div className="relative z-10 flex flex-col h-full">
                <div className="mb-6 inline-flex h-12 w-12 items-center justify-center bg-[#008080] text-white rounded-sm">
                  <Beaker className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2 font-['Helvetica_Now_Display']">Scientific</h3>
                <p className="text-gray-500 mb-8 flex-grow text-sm leading-relaxed font-['Roboto']">
                  Clean, structured, and objective. Grid-based layout focusing on data clarity and precision.
                </p>
                <div className="flex items-center text-[#008080] text-sm font-medium font-mono group-hover:gap-2 transition-all">
                  ACCESS_DATA <ArrowRight className="ml-2 h-4 w-4" />
                </div>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
