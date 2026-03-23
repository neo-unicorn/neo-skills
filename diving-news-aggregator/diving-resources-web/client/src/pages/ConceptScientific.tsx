import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, MapPin, Database, Filter, ChevronRight, Activity } from "lucide-react";

export default function ConceptScientific() {
  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] font-['Roboto']">
      {/* Top Bar */}
      <div className="bg-[#1D1D1F] text-white text-xs py-2 px-6 font-mono flex justify-between">
        <span>DIVING RESOURCES DATABASE V1.0</span>
        <span className="flex items-center gap-2"><div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div> SYSTEM ONLINE</span>
      </div>

      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 bg-[#008080] flex items-center justify-center text-white font-bold font-mono">DR</div>
            <h1 className="text-xl font-['Helvetica_Now_Display'] font-bold tracking-tight">DIVING RESOURCES</h1>
          </div>
          
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
            <a href="#" className="hover:text-[#008080] transition-colors">DATABASE</a>
            <a href="#" className="hover:text-[#008080] transition-colors">LOCATIONS</a>
            <a href="#" className="hover:text-[#008080] transition-colors">RESEARCH</a>
            <a href="#" className="hover:text-[#008080] transition-colors">EQUIPMENT</a>
          </nav>

          <div className="flex items-center gap-4">
            <Button variant="outline" className="font-mono text-xs h-8 border-gray-300">
              LOGIN
            </Button>
            <Button className="bg-[#008080] hover:bg-[#006666] text-white font-mono text-xs h-8">
              SUBMIT DATA
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="container mx-auto px-6 py-12 grid grid-cols-12 gap-12">
        
        {/* Left Sidebar - Filters */}
        <aside className="col-span-12 lg:col-span-3 space-y-8">
          <div>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 font-mono">SEARCH DATABASE</h3>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              <Input className="pl-9 bg-white border-gray-300 font-mono text-sm" placeholder="Keywords, ID, Coords..." />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 font-mono">FILTERS</h3>
            <div className="space-y-2">
              {['Wreck Diving', 'Cave Diving', 'Marine Biology', 'Conservation', 'Technical'].map((filter) => (
                <div key={filter} className="flex items-center justify-between group cursor-pointer py-1">
                  <span className="text-sm text-gray-600 group-hover:text-[#008080] transition-colors">{filter}</span>
                  <span className="text-xs text-gray-400 font-mono bg-gray-100 px-1.5 rounded group-hover:bg-[#008080]/10 group-hover:text-[#008080]">
                    {Math.floor(Math.random() * 1000)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 bg-gray-100 rounded border border-gray-200">
            <h4 className="text-sm font-bold mb-2 flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#FF4500]" />
              Daily Stats
            </h4>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <div className="text-xs text-gray-500 font-mono">NEW ENTRIES</div>
                <div className="text-xl font-bold">124</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 font-mono">VERIFIED</div>
                <div className="text-xl font-bold text-[#008080]">98%</div>
              </div>
            </div>
          </div>
        </aside>

        {/* Center Content - Hero & List */}
        <section className="col-span-12 lg:col-span-9 space-y-12">
          
          {/* Featured Entry */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0 border border-gray-200 bg-white shadow-sm">
            <div className="relative h-64 md:h-auto">
              <img src="/images/scientific_hero.jpg" alt="Featured" className="w-full h-full object-cover" />
              <div className="absolute bottom-0 left-0 bg-black/70 text-white text-xs font-mono px-3 py-1">
                IMG_ID: 8842_A
              </div>
            </div>
            <div className="p-8 flex flex-col justify-center">
              <div className="text-[#FF4500] text-xs font-bold font-mono mb-2 uppercase tracking-wider">Featured Expedition</div>
              <h2 className="text-3xl font-bold text-[#1D1D1F] mb-4 font-['Helvetica_Now_Display']">SS Thistlegorm Survey</h2>
              <p className="text-gray-600 mb-6 leading-relaxed text-sm">
                Comprehensive structural analysis and marine life inventory of the Red Sea's most famous wreck. 
                Updated photogrammetry data available for download.
              </p>
              <div className="grid grid-cols-2 gap-y-2 text-xs font-mono text-gray-500 mb-8 border-t border-b border-gray-100 py-4">
                <div>DEPTH: 30m</div>
                <div>VISIBILITY: 25m</div>
                <div>TEMP: 26°C</div>
                <div>COORD: 27.8083° N</div>
              </div>
              <Button variant="outline" className="self-start gap-2 border-[#1D1D1F] text-[#1D1D1F] hover:bg-[#1D1D1F] hover:text-white transition-colors rounded-none">
                ACCESS REPORT <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Data Table */}
          <div>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold">Recent Database Entries</h3>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0"><Filter className="w-4 h-4" /></Button>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0"><Database className="w-4 h-4" /></Button>
              </div>
            </div>

            <div className="overflow-x-auto border border-gray-200 bg-white">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-500 font-mono text-xs uppercase border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 font-medium">ID</th>
                    <th className="px-6 py-3 font-medium">Name</th>
                    <th className="px-6 py-3 font-medium">Type</th>
                    <th className="px-6 py-3 font-medium">Region</th>
                    <th className="px-6 py-3 font-medium text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {[
                    {id: '001', name: 'Blue Corner', type: 'Reef', region: 'Palau', rating: 9.8},
                    {id: '002', name: 'Yongala', type: 'Wreck', region: 'Australia', rating: 9.7},
                    {id: '003', name: 'Barracuda Point', type: 'Wall', region: 'Malaysia', rating: 9.6},
                    {id: '004', name: 'Liberty Wreck', type: 'Wreck', region: 'Indonesia', rating: 9.5},
                    {id: '005', name: 'Richelieu Rock', type: 'Seamount', region: 'Thailand', rating: 9.4},
                  ].map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50 transition-colors font-mono text-xs md:text-sm">
                      <td className="px-6 py-4 text-gray-400">#{row.id}</td>
                      <td className="px-6 py-4 font-medium text-[#008080] font-sans text-sm">{row.name}</td>
                      <td className="px-6 py-4">{row.type}</td>
                      <td className="px-6 py-4 flex items-center gap-2">
                        <MapPin className="w-3 h-3 text-gray-400" />
                        {row.region}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="inline-block w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full bg-[#008080]" style={{width: `${row.rating * 10}%`}}></div>
                        </span>
                        <span className="ml-2">{row.rating}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </section>
      </main>
    </div>
  );
}
