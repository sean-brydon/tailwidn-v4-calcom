'use client'

import { useState, useEffect, useRef } from 'react'

interface Screenshot {
  path: string
  v4Path: string
  mainPath: string
}

interface DiffData {
  diffPixels: number
  totalPixels: number
  diffPercentage: string
  diffImage: string
  dimensions: {
    width: number
    height: number
  }
}

export default function Home() {
  const [screenshots, setScreenshots] = useState<Screenshot[]>([])
  const [selectedScreenshot, setSelectedScreenshot] = useState<string | null>(null)
  const [diffData, setDiffData] = useState<DiffData | null>(null)
  const [sliderPosition, setSliderPosition] = useState(50)
  const [isLoading, setIsLoading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchScreenshots()
  }, [])

  useEffect(() => {
    if (selectedScreenshot) {
      fetchDiff(selectedScreenshot)
    }
  }, [selectedScreenshot])

  const fetchScreenshots = async () => {
    try {
      const response = await fetch('/api/screenshots')
      const data = await response.json()
      setScreenshots(data.screenshots || [])
      if (data.screenshots && data.screenshots.length > 0) {
        setSelectedScreenshot(data.screenshots[0].path)
      }
    } catch (error) {
      console.error('Error fetching screenshots:', error)
    }
  }

  const fetchDiff = async (path: string) => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/diff?path=${encodeURIComponent(path)}`)
      const data = await response.json()
      if (data.error) {
        console.error('Diff error:', data.error)
        setDiffData(null)
      } else {
        setDiffData(data)
      }
    } catch (error) {
      console.error('Error fetching diff:', error)
      setDiffData(null)
    } finally {
      setIsLoading(false)
    }
  }

  const handleMouseDown = () => {
    setIsDragging(true)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100))
    setSliderPosition(percentage)
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  useEffect(() => {
    if (isDragging) {
      const handleMouseMoveGlobal = (e: MouseEvent) => {
        if (!containerRef.current) return
        const rect = containerRef.current.getBoundingClientRect()
        const x = e.clientX - rect.left
        const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100))
        setSliderPosition(percentage)
      }

      const handleMouseUpGlobal = () => {
        setIsDragging(false)
      }

      window.addEventListener('mousemove', handleMouseMoveGlobal)
      window.addEventListener('mouseup', handleMouseUpGlobal)

      return () => {
        window.removeEventListener('mousemove', handleMouseMoveGlobal)
        window.removeEventListener('mouseup', handleMouseUpGlobal)
      }
    }
  }, [isDragging])

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8 text-gray-800">
          Screenshot Comparison Tool
        </h1>

        {/* Screenshot List */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">
            Available Screenshots
          </h2>
          <div className="flex flex-wrap gap-2">
            {screenshots.length === 0 ? (
              <p className="text-gray-500">
                No screenshots found. Add PNG files to ./v4/ and ./main/ folders.
              </p>
            ) : (
              screenshots.map((screenshot) => (
                <button
                  key={screenshot.path}
                  onClick={() => setSelectedScreenshot(screenshot.path)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    selectedScreenshot === screenshot.path
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {screenshot.path}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Comparison View */}
        {selectedScreenshot && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-700">
              Comparing: {selectedScreenshot}
            </h2>

            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            ) : diffData ? (
              <>
                {/* Statistics */}
                <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm text-gray-600">Total Pixels</div>
                    <div className="text-2xl font-bold text-gray-800">
                      {diffData.totalPixels.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm text-gray-600">Different Pixels</div>
                    <div className="text-2xl font-bold text-red-600">
                      {diffData.diffPixels.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm text-gray-600">Difference</div>
                    <div className="text-2xl font-bold text-red-600">
                      {diffData.diffPercentage}%
                    </div>
                  </div>
                </div>

                {/* Image Comparison */}
                <div
                  ref={containerRef}
                  className="relative border-2 border-gray-300 rounded-lg overflow-hidden bg-gray-200"
                  style={{
                    width: '100%',
                    maxWidth: diffData.dimensions.width,
                    aspectRatio: `${diffData.dimensions.width} / ${diffData.dimensions.height}`,
                  }}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                >
                  {/* Base image (v4) - full width background */}
                  <img
                    src={`/api/images/v4/${selectedScreenshot}`}
                    alt="v4 version"
                    className="absolute inset-0 w-full h-full"
                    style={{ 
                      zIndex: 1,
                      objectFit: 'contain',
                    }}
                  />

                  {/* Overlay image (main) - clipped to show left portion */}
                  <img
                    src={`/api/images/main/${selectedScreenshot}`}
                    alt="main version"
                    className="absolute inset-0 w-full h-full"
                    style={{
                      zIndex: 2,
                      objectFit: 'contain',
                      clipPath: `inset(0 ${100 - sliderPosition}% 0 0)`,
                    }}
                  />

                  {/* Slider */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-blue-600 cursor-ew-resize z-10"
                    style={{
                      left: `${sliderPosition}%`,
                    }}
                    onMouseDown={handleMouseDown}
                  >
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-blue-600 rounded-full border-4 border-white shadow-lg flex items-center justify-center hover:bg-blue-700 transition-colors">
                      <svg
                        className="w-5 h-5 text-white"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 9l4-4 4 4m0 6l-4 4-4-4"
                        />
                      </svg>
                    </div>
                  </div>

                  {/* Labels */}
                  <div className="absolute top-2 left-2 bg-black bg-opacity-70 text-white px-2 py-1 rounded text-sm z-20">
                    main (left)
                  </div>
                  <div className="absolute top-2 right-2 bg-black bg-opacity-70 text-white px-2 py-1 rounded text-sm z-20">
                    v4 (right)
                  </div>
                </div>

                {/* Diff Image */}
                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-2 text-gray-700">
                    Pixel Difference Visualization
                  </h3>
                  <div className="border-2 border-gray-300 rounded-lg overflow-hidden inline-block">
                    <img
                      src={diffData.diffImage}
                      alt="Difference"
                      className="max-w-full h-auto"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="text-gray-500 py-8 text-center">
                Error loading comparison data. Make sure both images exist and have the same dimensions.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

