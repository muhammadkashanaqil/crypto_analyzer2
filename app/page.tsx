"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Upload, FileText, Search, CheckCircle, MessageCircle, Image, Loader2 } from "lucide-react"
import { WalletConnection } from "@/components/wallet-connection"
import { useRouter } from "next/navigation"

export default function HomePage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileUrl, setFileUrl] = useState("")
  const [isAnalyzing, setIsAnalyzing] = useState(false)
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
    setFileUrl("") // Clear URL when file is selected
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

  // Validate URL format
  const isValidUrl = (url: string): boolean => {
    try {
      const urlObj = new URL(url)
      return ['http:', 'https:'].includes(urlObj.protocol)
    } catch {
      return false
    }
  }

  // Convert file to base64 for JSON sending (fallback method)
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = error => reject(error)
    })
  }

  const handleAnalyze = async () => {
    if (!selectedFile && !fileUrl.trim()) return

    setIsAnalyzing(true)
    console.log('Starting analysis for:', selectedFile ? selectedFile.name : fileUrl)
    
    try {
      if (selectedFile) {
        // Handle file upload (existing working method)
        try {
          console.log('Attempting FormData upload...')
          const formData = new FormData()
          formData.append('file', selectedFile)

          const response = await fetch('/api/analyze', {
            method: 'POST',
            body: formData,
          })

          if (response.ok) {
            const result = await response.json()
            console.log('FormData upload successful')
            
            // Store analysis result in sessionStorage
            sessionStorage.setItem('analysisResult', JSON.stringify(result.analysis))
            sessionStorage.setItem('uploadedFile', JSON.stringify({
              name: selectedFile.name,
              type: selectedFile.type,
              size: selectedFile.size
            }))

            // Navigate to analysis page
            router.push('/analysis')
            return
          } else {
            console.log('FormData upload failed, trying JSON method...')
            throw new Error('FormData method failed')
          }
        } catch (formDataError) {
          console.log('FormData error:', formDataError)
          
          // Fallback to JSON with base64
          console.log('Attempting JSON upload with base64...')
          const base64Data = await fileToBase64(selectedFile)
          
          const response = await fetch('/api/analyze', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              type: 'file',
              fileData: base64Data,
              fileName: selectedFile.name,
              contentType: selectedFile.type,
              fileSize: selectedFile.size
            }),
          })

          if (!response.ok) {
            const error = await response.json()
            throw new Error(error.error || 'Analysis failed')
          }

          const result = await response.json()
          console.log('JSON upload successful')
          
          // Store analysis result in sessionStorage
          sessionStorage.setItem('analysisResult', JSON.stringify(result.analysis))
          sessionStorage.setItem('uploadedFile', JSON.stringify({
            name: selectedFile.name,
            type: selectedFile.type,
            size: selectedFile.size
          }))

          // Navigate to analysis page
          router.push('/analysis')
        }
      } else if (fileUrl.trim()) {
        // Handle URL analysis - NEW FUNCTIONALITY
        const trimmedUrl = fileUrl.trim()
        
        // Validate URL format
        if (!isValidUrl(trimmedUrl)) {
          alert('Please enter a valid URL starting with http:// or https://')
          return
        }

        console.log('Analyzing URL:', trimmedUrl)

        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            type: 'url',
            url: trimmedUrl
          }),
        })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error || 'URL analysis failed')
        }

        const result = await response.json()
        console.log('URL analysis successful:', result)
        
        // Store analysis result in sessionStorage
        sessionStorage.setItem('analysisResult', JSON.stringify(result.analysis))
        sessionStorage.setItem('uploadedFile', JSON.stringify({
          name: trimmedUrl.split('/').pop() || 'URL Content',
          type: 'URL',
          size: 0,
          url: trimmedUrl
        }))

        // Navigate to analysis page
        router.push('/analysis')
      }

    } catch (error) {
      console.error('Analysis error:', error)
      alert(`Analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <div className="min-h-screen bg-background" style={{ backgroundColor: '#0c121dff'}}>
      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <FileText className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-3xl font-bold text-foreground" style={{ fontFamily: 'Chunko Bold Demo' }}>CryptoAnalyzer</span>
        </div>
        <WalletConnection />
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="grid lg:grid-cols-2 gap-8 items-start">
          {/* Left Column - Content */}
          <div className="space-y-8">
            <div className="space-y-4" style={{ fontFamily: 'Gilroy' }}>
              <h1 className="text-4xl font-bold text-balance">
                <span className="text-primary" style={{ fontFamily: 'Chunko Bold Demo' }}>Analytics</span>
                <br />
                <span className="text-foreground" style={{ fontFamily: 'Chunko Bold Demo' }}>Tool</span>
              </h1>
              <p className="text-lg text-muted-foreground text-pretty leading-relaxed">
                Understand complex content in seconds. Upload a file or paste a URL to analyze crypto content - whitepapers,
                audits, threads, or on-chain data and get instant insights.
              </p>
            </div>

            {/* Features List */}
            <div className="space-y-4" style={{ fontFamily: 'Gilroy' }}>
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-primary" />
                <span className="text-foreground">Summary in plain English (or degen-speak)</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-primary" />
                <span className="text-foreground">Keywords & definitions (DeFi, restaking, MEV, etc.)</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-primary" />
                <span className="text-foreground">Main argument or narrative (What are they actually saying?)</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-primary" />
                <span className="text-foreground">AI chat assistant to explore further</span>
              </div>
            </div>
          </div>

          {/* Right Column - Upload Area */}
          <div className="space-y-6">
            <Card className="bg-card border-border" style={{ backgroundColor: '#151a24ff'}}>
              <CardContent className="p-6">
                <div className="space-y-4" style={{ fontFamily: 'Gilroy' }}>
                  <div className="flex items-center gap-2 mb-4">
                    <Upload className="w-5 h-5 text-primary" />
                    <h3 className="text-lg font-semibold text-card-foreground">Upload Files or Analyze URLs</h3>
                  </div>

                  {/* File Upload Area */}
                  <div
                    className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer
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
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 p-3 bg-background rounded-lg border mx-auto max-w-sm">
                          <div className="text-primary">
                            {getFileIcon(selectedFile.type)}
                          </div>
                          <div className="text-left flex-1">
                            <div className="font-medium text-sm">{selectedFile.name}</div>
                            <div className="text-xs text-muted-foreground">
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
                      <div className="space-y-3">
                        <div className="text-4xl">📄</div>
                        <div>
                          <div className="font-medium">Drag and drop your file here</div>
                          <div className="text-sm text-muted-foreground mt-1">
                            Choose a file or drag & drop it here
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            JPEG, PNG, and PDF formats, up to 10MB
                          </div>
                        </div>
                        <Button variant="outline" size="sm" style={{ fontFamily: 'Chunko Bold Demo' }}>
                          Browse
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="text-center text-muted-foreground">or</div>

                  <div className="space-y-2">
                    <Input
                      placeholder="https://example.com/crypto-whitepaper.pdf"
                      value={fileUrl}
                      onChange={(e) => {
                        setFileUrl(e.target.value)
                        if (e.target.value.trim()) {
                          setSelectedFile(null) // Clear file when URL is entered
                        }
                      }}
                      className="bg-input border-border text-foreground"
                    />
                    {fileUrl.trim() && !isValidUrl(fileUrl.trim()) && (
                      <p className="text-xs text-red-400">Please enter a valid URL starting with http:// or https://</p>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => setFileUrl("")}
                      className="w-full bg-transparent"
                      disabled={!fileUrl.trim()}
                      style={{ fontFamily: 'Chunko Bold Demo' }}
                    >
                      Clear URL
                    </Button>
                  </div>

                  <Button
                    onClick={handleAnalyze}
                    disabled={(!selectedFile && !fileUrl.trim()) || isAnalyzing || (fileUrl.trim() && !isValidUrl(fileUrl.trim()))}
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                    style={{ fontFamily: 'Chunko Bold Demo' }}
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      `Analyze ${selectedFile ? 'File' : fileUrl.trim() ? 'URL' : 'Content'}`
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Steps Section */}
        <div className="mt-16 grid md:grid-cols-4 gap-8" style={{ fontFamily: 'Gilroy' }}>
          <div className="text-center space-y-4">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto">
              <Upload className="w-6 h-6 text-primary" style={{ color: "white" }}/>
            </div>
            <h3 className="font-semibold text-primary" style={{ color: "white" }}>Step 1:</h3>
            <p className="text-sm text-muted-foreground" style={{ color: "white" }}>Upload file or paste URL of crypto content</p>
          </div>

          <div className="text-center space-y-4">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto">
              <Search className="w-6 h-6 text-primary" style={{ color: "white" }}/>
            </div>
            <h3 className="font-semibold text-primary" style={{ color: "white" }}>Step 2:</h3>
            <p className="text-sm text-muted-foreground" style={{ color: "white" }}>AI analyzes the content and extracts key insights</p>
          </div>

          <div className="text-center space-y-4">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto">
              <CheckCircle className="w-6 h-6 text-primary" style={{ color: "white" }}/>
            </div>
            <h3 className="font-semibold text-primary" style={{ color: "white" }}>Step 3:</h3>
            <p className="text-sm text-muted-foreground" style={{ color: "white" }}>Get plain English summaries and key definitions</p>
          </div>

          <div className="text-center space-y-4">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto">
              <MessageCircle className="w-6 h-6 text-primary" style={{ color: "white" }}/>
            </div>
            <h3 className="font-semibold text-primary" style={{ color: "white" }}>Step 4:</h3>
            <p className="text-sm text-muted-foreground" style={{ color: "white" }}>Chat with AI to explore deeper insights and ask questions</p>
          </div>
        </div>
      </main>
    </div>
  )
}