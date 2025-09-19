"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Upload, FileText, Image, Loader2 } from "lucide-react"
import { WalletConnection } from "@/components/wallet-connection"
import { useRouter } from "next/navigation"

export default function HomePage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  const supportedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'image/gif']
  const maxSize = 10 * 1024 * 1024 // 10MB

  const handleFileSelect = (file: File) => {
    // Validate file type
    if (!supportedTypes.includes(file.type)) {
      alert('Unsupported file type. Please upload PDF, PNG, JPG, or GIF files.')
      return
    }

    // Validate file size
    if (file.size > maxSize) {
      alert(`File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds 10MB limit.`)
      return
    }

    setSelectedFile(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    
    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const getFileIcon = (fileType: string) => {
    if (fileType === 'application/pdf') return <FileText className="w-8 h-8" />
    if (fileType.startsWith('image/')) return <Image className="w-8 h-8" />
    return <FileText className="w-8 h-8" />
  }

  const handleAnalyze = async () => {
    if (!selectedFile) return

    setIsUploading(true)
    
    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Analysis failed')
      }

      const result = await response.json()
      
      // Store analysis result in sessionStorage for the analysis page
      sessionStorage.setItem('analysisResult', JSON.stringify(result.analysis))
      sessionStorage.setItem('uploadedFile', JSON.stringify({
        name: selectedFile.name,
        type: selectedFile.type,
        size: selectedFile.size
      }))

      // Navigate to analysis page
      router.push('/analysis')

    } catch (error) {
      console.error('Analysis error:', error)
      alert(`Analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
            <span className="text-sm font-bold text-primary-foreground">S</span>
          </div>
          <span className="font-medium text-2xl text-foreground" style={{fontFamily: 'Chunko Bold Demo'}}>
            SUI Crypto Analyzer
          </span>
        </div>
        <WalletConnection />
      </header>

      {/* Main Content */}
      <div className="flex items-center justify-center min-h-[calc(100vh-73px)] p-6">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-primary mb-4" style={{fontFamily: 'Chunko Bold Demo'}}>
              Crypto Content Analyzer
            </h1>
            <p className="text-lg text-muted-foreground">
              Upload images or PDFs containing crypto/Web3 content for AI-powered analysis and insights
            </p>
          </div>

          <Card className="w-full">
            <CardContent className="p-6">
              {/* File Upload Area */}
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer
                  ${isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}
                  ${selectedFile ? 'border-primary bg-primary/5' : ''}
                `}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept=".pdf,.png,.jpg,.jpeg,.gif"
                  onChange={handleFileInput}
                />

                {selectedFile ? (
                  <div className="flex flex-col items-center gap-4">
                    <div className="flex items-center gap-3 p-4 bg-background rounded-lg border">
                      <div className="text-primary">
                        {getFileIcon(selectedFile.type)}
                      </div>
                      <div className="text-left">
                        <div className="font-medium">{selectedFile.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {(selectedFile.size / 1024 / 1024).toFixed(2)} MB • {selectedFile.type.includes('pdf') ? 'PDF' : 'Image'}
                        </div>
                      </div>
                    </div>
                    <Button 
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedFile(null)
                      }}
                      variant="outline"
                      size="sm"
                    >
                      Remove File
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4">
                    <Upload className="w-12 h-12 text-muted-foreground" />
                    <div>
                      <div className="text-lg font-medium">Drop your files here or click to browse</div>
                      <div className="text-sm text-muted-foreground mt-1">
                        Supports PDF, PNG, JPG, GIF files up to 10MB
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Analyze Button */}
              <div className="mt-6 flex justify-center">
                <Button 
                  onClick={handleAnalyze}
                  disabled={!selectedFile || isUploading}
                  size="lg"
                  className="w-full max-w-xs"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    'Analyze Content'
                  )}
                </Button>
              </div>

              {/* Supported Features */}
              <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                <div className="p-4">
                  <div className="text-2xl mb-2">🔍</div>
                  <div className="font-medium">AI Analysis</div>
                  <div className="text-sm text-muted-foreground">Powered by Gemini 2.0 Flash</div>
                </div>
                <div className="p-4">
                  <div className="text-2xl mb-2">📊</div>
                  <div className="font-medium">Crypto Insights</div>
                  <div className="text-sm text-muted-foreground">DeFi, Web3, and blockchain focus</div>
                </div>
                <div className="p-4">
                  <div className="text-2xl mb-2">⚡</div>
                  <div className="font-medium">Fast Processing</div>
                  <div className="text-sm text-muted-foreground">Results in seconds</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}