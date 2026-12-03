import { Component, useEffect } from 'react'
import { ThemeProvider, useTheme } from './context/ThemeContext'
import { LenisContext } from './context/LenisContext'
import Navbar from './components/Navbar'
import AnimatedGradient from './components/ui/animated-gradient'
import HeroSection from './components/inputs/sections/HeroSection'
import AboutSection from './components/inputs/sections/AboutSection'
import SkillsSection from './components/inputs/sections/SkillSection'
import Certificates from './components/inputs/sections/Certificates'
import ProjectsSection from './components/inputs/sections/Projects'
import ContactSection from './components/inputs/sections/ContactSection'
import Footer from './components/inputs/sections/Footer'
import { useLenis } from './hooks/useLenis'

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      console.error('Application render error:', error)
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-6 text-center">
          <div className="space-y-3 max-w-md">
            <h1 className="text-xl font-bold">Something went wrong</h1>
            <p className="text-sm text-slate-300">
              Please reload the page to restore the application.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

const MainContent = () => {
  const { isDarkMode } = useTheme();

  return (
    <>
      {/* Root-Level Persistent Animated Dynamic WebGL Background */}
      <div
        className={`fixed inset-0 -z-50 pointer-events-none transition-colors duration-700 ${
          isDarkMode ? 'bg-[#0A0E1A]' : 'bg-[#F8FAFC]'
        }`}
        style={{ minHeight: '100lvh' }}
      >
        <AnimatedGradient
          isDarkMode={isDarkMode}
          noise={{ opacity: isDarkMode ? 0.3 : 0.15, scale: 1 }}
        />
      </div>

      {/* Root Viewport-Fixed Floating Navbar */}
      <Navbar />

      {/* Website Content */}
      <div id="page-root" className="relative z-10 bg-transparent">
        <HeroSection />
        <AboutSection />
        <SkillsSection />
        <Certificates />
        <ProjectsSection />
        <ContactSection />
        <Footer />
      </div>
    </>
  )
}

const App = () => {
  const lenisRef = useLenis()

  // Force scroll to top on every fresh reload
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }, [])

  return (
    <AppErrorBoundary>
      <LenisContext.Provider value={lenisRef}>
        <ThemeProvider>
          <MainContent />
        </ThemeProvider>
      </LenisContext.Provider>
    </AppErrorBoundary>
  )
}

export default App
