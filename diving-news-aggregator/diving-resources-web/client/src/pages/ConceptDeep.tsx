import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Anchor, Compass, Map, ExternalLink } from "lucide-react";

export default function ConceptDeep() {
  return (
    <div className="min-h-screen bg-[#0a192f] text-slate-200 font-sans selection:bg-[#64ffda] selection:text-[#0a192f]">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 border-b border-white/10 backdrop-blur-md bg-[#0a192f]/80">
        <div className="container mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#0077be] to-[#64ffda] rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(100,255,218,0.3)]">
              <Anchor className="text-[#0a192f] w-6 h-6" />
            </div>
            <span className="text-2xl font-['Oswald'] font-bold tracking-widest text-white uppercase">DeepBlue</span>
          </div>
          <div className="hidden md:flex items-center gap-8 font-['Montserrat'] text-sm font-semibold tracking-wide">
            <a href="#" className="hover:text-[#64ffda] transition-colors">DESTINATIONS</a>
            <a href="#" className="hover:text-[#64ffda] transition-colors">GEAR</a>
            <a href="#" className="hover:text-[#64ffda] transition-colors">TRAINING</a>
            <a href="#" className="hover:text-[#64ffda] transition-colors">COMMUNITY</a>
            <Button className="bg-transparent border border-[#64ffda] text-[#64ffda] hover:bg-[#64ffda]/10 rounded-none px-6 tracking-wider">
              LOGIN
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="relative h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src="/images/deep_hero.jpg" 
            alt="Deep Ocean" 
            className="w-full h-full object-cover opacity-60 scale-105 animate-[pulse_10s_ease-in-out_infinite]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a192f]/30 via-[#0a192f]/60 to-[#0a192f]"></div>
          {/* Subtle light rays overlay could go here */}
        </div>

        <div className="container relative z-10 px-6 pt-20 text-center">
          <h1 className="text-5xl md:text-8xl font-['Oswald'] font-bold text-white mb-6 tracking-tight leading-tight drop-shadow-2xl">
            EXPLORE THE <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#64ffda] to-[#0077be]">ABYSS</span>
          </h1>
          <p className="text-lg md:text-xl text-slate-300 max-w-2xl mx-auto mb-12 font-light leading-relaxed">
            The ultimate curated directory for divers. Discover the world's best dive sites, 
            schools, and equipment reviews in one immersive hub.
          </p>
          
          <div className="max-w-3xl mx-auto relative group">
            <div className="absolute inset-0 bg-[#64ffda]/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
            <div className="relative flex items-center bg-white/5 backdrop-blur-xl border border-white/10 rounded-full p-2 transition-all duration-300 focus-within:bg-white/10 focus-within:border-[#64ffda]/50 focus-within:shadow-[0_0_30px_rgba(100,255,218,0.1)]">
              <Search className="w-6 h-6 text-slate-400 ml-4" />
              <Input 
                type="text" 
                placeholder="Search for dive sites, gear, or articles..." 
                className="border-none bg-transparent text-white placeholder:text-slate-400 h-12 text-lg focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              <Button className="rounded-full bg-[#64ffda] text-[#0a192f] hover:bg-[#4cdbb9] px-8 h-12 font-bold tracking-wide">
                DIVE IN
              </Button>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-50 animate-bounce">
          <span className="text-[10px] tracking-[0.3em] uppercase">Scroll</span>
          <div className="w-[1px] h-12 bg-gradient-to-b from-white to-transparent"></div>
        </div>
      </header>

      {/* Featured Categories */}
      <section className="py-32 relative">
        <div className="absolute inset-0 bg-[url('/images/deep_texture.jpg')] bg-cover bg-fixed opacity-10 mix-blend-overlay"></div>
        <div className="container mx-auto px-6 relative z-10">
          <div className="flex items-end justify-between mb-16">
            <div>
              <h2 className="text-4xl font-['Oswald'] font-bold text-white mb-2">CURATED COLLECTIONS</h2>
              <div className="h-1 w-20 bg-[#64ffda]"></div>
            </div>
            <a href="#" className="text-[#64ffda] hover:text-white transition-colors flex items-center gap-2 text-sm font-bold tracking-wider">
              VIEW ALL <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { title: "Technical Diving", count: "42 Resources", icon: Compass },
              { title: "Underwater Photo", count: "18 Galleries", icon: Map },
              { title: "Conservation", count: "25 Organizations", icon: Anchor },
            ].map((item, i) => (
              <Card key={i} className="group bg-[#112240] border-none overflow-hidden relative hover:-translate-y-2 transition-transform duration-500">
                <div className="absolute inset-0 bg-gradient-to-br from-[#64ffda]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="p-8 relative z-10">
                  <item.icon className="w-12 h-12 text-[#64ffda] mb-6 stroke-[1.5]" />
                  <h3 className="text-2xl font-['Oswald'] text-white mb-2">{item.title}</h3>
                  <p className="text-slate-400 font-mono text-sm">{item.count}</p>
                </div>
                <div className="h-1 w-0 bg-[#64ffda] absolute bottom-0 left-0 group-hover:w-full transition-all duration-700 ease-out"></div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Content Grid */}
      <section className="py-20 bg-[#020c1b]">
        <div className="container mx-auto px-6">
           <h2 className="text-3xl font-['Oswald'] text-white mb-12 text-center">LATEST DISCOVERIES</h2>
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
             {[1, 2, 3, 4].map((_, i) => (
               <div key={i} className="group cursor-pointer">
                 <div className="aspect-[4/5] overflow-hidden rounded-sm mb-4 relative">
                   <img 
                     src={`https://images.unsplash.com/photo-${1544551163 + i}-07af3dc47da3?auto=format&fit=crop&w=800&q=80`} 
                     alt="Dive site" 
                     className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 grayscale group-hover:grayscale-0"
                   />
                   <div className="absolute inset-0 bg-gradient-to-t from-[#020c1b] via-transparent to-transparent opacity-80"></div>
                   <div className="absolute bottom-4 left-4">
                     <span className="text-[#64ffda] text-xs font-mono mb-1 block">LOCATION 0{i+1}</span>
                     <h4 className="text-white font-bold text-lg">The Blue Hole</h4>
                   </div>
                 </div>
               </div>
             ))}
           </div>
        </div>
      </section>
    </div>
  );
}
