import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Sun, Palmtree, Fish, Waves } from "lucide-react";

export default function ConceptTropical() {
  return (
    <div className="min-h-screen bg-[#FFF9F0] text-[#000033] font-['Space_Grotesk'] selection:bg-[#FF69B4] selection:text-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-[#FFF9F0]/90 border-b-4 border-[#000033] backdrop-blur-sm">
        <div className="container mx-auto px-6 h-24 flex items-center justify-between">
          <div className="flex items-center gap-2 rotate-[-2deg] hover:rotate-0 transition-transform">
            <div className="bg-[#FFD700] border-4 border-[#000033] p-2 rounded-full shadow-[4px_4px_0px_#000033]">
              <Sun className="w-8 h-8 text-[#000033]" />
            </div>
            <span className="text-3xl font-['Syne'] font-extrabold tracking-tighter text-[#000033]">DIVE<span className="text-[#FF69B4]">POP</span></span>
          </div>
          
          <div className="hidden md:flex items-center gap-6 font-bold text-lg">
            <a href="#" className="hover:text-[#FF69B4] hover:underline decoration-4 decoration-[#40E0D0] underline-offset-4 transition-all">SPOTS</a>
            <a href="#" className="hover:text-[#FF69B4] hover:underline decoration-4 decoration-[#40E0D0] underline-offset-4 transition-all">GEAR</a>
            <a href="#" className="hover:text-[#FF69B4] hover:underline decoration-4 decoration-[#40E0D0] underline-offset-4 transition-all">TRIPS</a>
            <Button className="bg-[#40E0D0] text-[#000033] border-4 border-[#000033] shadow-[4px_4px_0px_#000033] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#000033] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all font-black text-lg px-8 py-6 rounded-xl">
              JOIN CLUB
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="pt-40 pb-20 px-6 relative overflow-hidden">
        {/* Decorative Background Elements */}
        <div className="absolute top-32 right-[-5%] w-64 h-64 bg-[#FF69B4] rounded-full blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute bottom-10 left-[-5%] w-80 h-80 bg-[#40E0D0] rounded-full blur-3xl opacity-20"></div>
        
        <div className="container mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative z-10">
          <div>
            <div className="inline-block bg-[#FFD700] border-2 border-[#000033] px-4 py-1 rounded-full font-bold mb-6 shadow-[2px_2px_0px_#000033] rotate-[-1deg]">
              🌊 #1 Diving Community
            </div>
            <h1 className="text-6xl md:text-8xl font-['Syne'] font-extrabold leading-[0.9] mb-8 text-[#000033]">
              DIVE INTO <br/>
              <span className="text-[#40E0D0] stroke-black" style={{WebkitTextStroke: "3px #000033"}}>PARADISE</span>
            </h1>
            <p className="text-xl md:text-2xl font-medium mb-10 max-w-lg leading-snug">
              Find the wildest dive spots, coolest gear, and best buddies. No boring stuff allowed.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Input 
                  className="w-full h-16 text-xl border-4 border-[#000033] rounded-xl shadow-[4px_4px_0px_#000033] bg-white pl-12 placeholder:text-gray-400 focus-visible:ring-0"
                  placeholder="Where to next?"
                />
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-[#000033]" />
              </div>
              <Button className="h-16 bg-[#FF69B4] text-white border-4 border-[#000033] shadow-[4px_4px_0px_#000033] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#000033] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all font-black text-xl px-8 rounded-xl">
                LET'S GO!
              </Button>
            </div>
          </div>

          <div className="relative group">
            <div className="absolute inset-0 bg-[#000033] rounded-3xl translate-x-4 translate-y-4 group-hover:translate-x-2 group-hover:translate-y-2 transition-transform"></div>
            <img 
              src="/images/tropical_hero.jpg" 
              alt="Tropical Diving" 
              className="relative z-10 w-full rounded-3xl border-4 border-[#000033] object-cover aspect-[4/3] group-hover:-translate-x-1 group-hover:-translate-y-1 transition-transform"
            />
            
            {/* Floating Stickers */}
            <div className="absolute -top-6 -right-6 bg-white p-4 rounded-2xl border-4 border-[#000033] shadow-[4px_4px_0px_#000033] rotate-[10deg] z-20 animate-[bounce_3s_infinite]">
              <span className="text-4xl">🐠</span>
            </div>
            <div className="absolute -bottom-6 -left-6 bg-[#FFD700] px-6 py-3 rounded-full border-4 border-[#000033] shadow-[4px_4px_0px_#000033] rotate-[-5deg] z-20">
              <span className="font-['Syne'] font-bold text-xl">100% FUN</span>
            </div>
          </div>
        </div>
      </header>

      {/* Marquee */}
      <div className="bg-[#000033] text-white py-4 border-y-4 border-[#000033] overflow-hidden whitespace-nowrap rotate-[1deg] scale-105">
        <div className="inline-flex gap-8 animate-[marquee_20s_linear_infinite] font-['Syne'] font-bold text-2xl uppercase">
          <span>• Scuba Diving</span>
          <span>• Free Diving</span>
          <span>• Snorkeling</span>
          <span>• Mermaid</span>
          <span>• Tech Diving</span>
          <span>• Scuba Diving</span>
          <span>• Free Diving</span>
          <span>• Snorkeling</span>
          <span>• Mermaid</span>
          <span>• Tech Diving</span>
        </div>
      </div>

      {/* Bento Grid */}
      <section className="py-24 container mx-auto px-6">
        <h2 className="text-5xl font-['Syne'] font-extrabold mb-12 text-center text-[#000033]">
          PICK YOUR <span className="bg-[#FF69B4] text-white px-2 transform -skew-x-6 inline-block">VIBE</span>
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[200px]">
          <Card className="md:col-span-2 row-span-2 bg-[#40E0D0] border-4 border-[#000033] shadow-[8px_8px_0px_#000033] rounded-3xl p-8 flex flex-col justify-between hover:-translate-y-2 transition-transform cursor-pointer overflow-hidden relative">
            <Palmtree className="w-32 h-32 absolute -bottom-4 -right-4 text-[#000033]/10" />
            <div className="z-10">
              <h3 className="text-4xl font-['Syne'] font-bold mb-4">Tropical Getaways</h3>
              <p className="text-lg font-medium max-w-md">The best resorts and liveaboards for your next sun-soaked adventure.</p>
            </div>
            <Button className="self-start mt-4 bg-white text-[#000033] border-2 border-[#000033] hover:bg-[#FFD700]">Explore</Button>
          </Card>

          <Card className="bg-[#FFD700] border-4 border-[#000033] shadow-[8px_8px_0px_#000033] rounded-3xl p-6 flex flex-col items-center justify-center text-center hover:-translate-y-2 transition-transform cursor-pointer">
            <Fish className="w-16 h-16 mb-4" />
            <h3 className="text-2xl font-bold">Marine Life</h3>
          </Card>

          <Card className="bg-[#FF69B4] border-4 border-[#000033] shadow-[8px_8px_0px_#000033] rounded-3xl p-6 flex flex-col items-center justify-center text-center hover:-translate-y-2 transition-transform cursor-pointer">
            <Waves className="w-16 h-16 mb-4 text-white" />
            <h3 className="text-2xl font-bold text-white">Conditions</h3>
          </Card>
          
          <Card className="md:col-span-3 bg-[url('/images/tropical_pattern.jpg')] bg-contain border-4 border-[#000033] shadow-[8px_8px_0px_#000033] rounded-3xl p-8 flex items-center justify-center hover:-translate-y-2 transition-transform cursor-pointer group">
             <div className="bg-white/90 backdrop-blur border-4 border-[#000033] px-12 py-6 rounded-2xl transform group-hover:scale-110 transition-transform">
               <h3 className="text-3xl font-['Syne'] font-bold">SHOP GEAR</h3>
             </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
