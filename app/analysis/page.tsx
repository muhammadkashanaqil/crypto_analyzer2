"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Share, Download, Copy } from "lucide-react"
import { WalletConnection } from "@/components/wallet-connection"
import { ChatInterface } from "@/components/chat-interface"

type ChatMessage = {
  role: "assistant" | "user";
  content: string;
};

type AnalysisResult = {
  summary: string;
  keywords: string[];
  mainArgument: string;
  confidence: number;
  fileType: string;
  fileName: string;
  analyzedAt: string;
  ai_model?: string;
  file_size?: string;
  content_length?: number;
  processing_time?: string;
  debug_info?: any;
};

type UploadedFile = {
  name: string;
  type: string;
  size: number;
};

export default function AnalysisPage() {
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Ask me anything about your crypto content analysis results! I can help explain the insights, keywords, or main arguments.",
    },
  ])
  const [inputMessage, setInputMessage] = useState("")

  useEffect(() => {
    // Load analysis result from sessionStorage
    const storedResult = sessionStorage.getItem('analysisResult')
    const storedFile = sessionStorage.getItem('uploadedFile')
    
    if (storedResult) {
      try {
        setAnalysisResult(JSON.parse(storedResult))
      } catch (e) {
        console.error('Failed to parse analysis result:', e)
      }
    }
    
    if (storedFile) {
      try {
        setUploadedFile(JSON.parse(storedFile))
      } catch (e) {
        console.error('Failed to parse uploaded file:', e)
      }
    }
  }, [])

  const handleSendMessage = () => {
    if (!inputMessage.trim()) return

    setChatMessages((prev) => [
      ...prev,
      { role: "user" as const, content: inputMessage },
      {
        role: "assistant" as const,
        content: generateChatResponse(inputMessage, analysisResult),
      },
    ])
    setInputMessage("")
  }

  const generateChatResponse = (message: string, analysis: AnalysisResult | null): string => {
    if (!analysis) return "I don't have analysis results to discuss. Please upload and analyze a file first."
    
    const lowerMessage = message.toLowerCase()
    
    if (lowerMessage.includes('summary') || lowerMessage.includes('summarize')) {
      return `The analysis summary is: "${analysis.summary}"`
    }
    
    if (lowerMessage.includes('keyword') || lowerMessage.includes('terms')) {
      return `The key terms identified are: ${analysis.keywords.join(', ')}. These are important concepts in the crypto/Web3 space that were central to your document.`
    }
    
    if (lowerMessage.includes('argument') || lowerMessage.includes('thesis') || lowerMessage.includes('main point')) {
      return `The main argument of your document is: "${analysis.mainArgument}"`
    }
    
    if (lowerMessage.includes('confidence') || lowerMessage.includes('accurate')) {
      return `The analysis confidence is ${(analysis.confidence * 100).toFixed(1)}%, which indicates high accuracy. This was analyzed using ${analysis.ai_model || 'advanced AI'}.`
    }
    
    // Default response
    return "I can help explain any aspect of your crypto content analysis. Try asking about the summary, keywords, main argument, or specific crypto terms mentioned in your document."
  }

  const handleBack = () => {
    // Clear sessionStorage when going back
    sessionStorage.removeItem('analysisResult')
    sessionStorage.removeItem('uploadedFile')
    window.location.href = "/"
  }

  const getFileIcon = (fileType: string) => {
    if (fileType === 'application/pdf') return '📑'
    if (fileType.startsWith('image/')) return '🖼️'
    return '📄'
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      alert('Copied to clipboard!')
    }).catch(() => {
      alert('Failed to copy to clipboard')
    })
  }

  const exportResults = () => {
    if (!analysisResult) return
    
    const exportData = {
      file: uploadedFile,
      analysis: analysisResult,
      exportedAt: new Date().toISOString()
    }
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `crypto-analysis-${uploadedFile?.name || 'results'}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  if (!analysisResult || !uploadedFile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">No Analysis Results Found</h2>
          <p className="text-muted-foreground mb-4">Please upload and analyze a file first.</p>
          <Button onClick={handleBack}>Go Back to Upload</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={handleBack} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            <div className="text-2xl">{getFileIcon(uploadedFile.type)}</div>
            <span className="font-medium text-2xl text-foreground" style={{fontFamily: 'Chunko Bold Demo'}}>
              {uploadedFile.name}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" className="gap-2" onClick={exportResults}>
            <Download className="w-4 h-4" />
            Export
          </Button>
          <WalletConnection />
        </div>
      </header>

      {/* Main Content - Split View */}
      <div className="flex h-[calc(100vh-73px)]">
        {/* Left Panel - File Info & Metadata */}
        <div className="w-1/2 border-r border-border">
          <div className="p-6 h-full overflow-y-auto">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-primary mb-4" style={{fontFamily: 'Chunko Bold Demo'}}>
                File Information
              </h2>
              
              <div className="space-y-4">
                <div className="p-4 bg-muted rounded-lg">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="text-3xl">{getFileIcon(uploadedFile.type)}</div>
                    <div>
                      <div className="font-medium">{uploadedFile.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB • {uploadedFile.type.includes('pdf') ? 'PDF Document' : 'Image File'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="p-3 bg-muted rounded">
                    <div className="font-medium">AI Model</div>
                    <div className="text-muted-foreground">{analysisResult.ai_model || 'Gemini 2.0 Flash'}</div>
                  </div>
                  <div className="p-3 bg-muted rounded">
                    <div className="font-medium">Confidence</div>
                    <div className="text-muted-foreground">{(analysisResult.confidence * 100).toFixed(1)}%</div>
                  </div>
                  <div className="p-3 bg-muted rounded">
                    <div className="font-medium">Analyzed</div>
                    <div className="text-muted-foreground">
                      {new Date(analysisResult.analyzedAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="p-3 bg-muted rounded">
                    <div className="font-medium">Content Length</div>
                    <div className="text-muted-foreground">
                      {analysisResult.content_length ? `${analysisResult.content_length} chars` : 'N/A'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel - Analysis Results */}
        <div className="w-1/2 flex flex-col">
          <div className="flex-1 overflow-y-auto">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-primary mb-6">Crypto Content Analysis</h2>
              
              {/* Summary */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-medium">📝 Executive Summary</h3>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => copyToClipboard(analysisResult.summary)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
                <div className="p-4 bg-muted rounded-lg">
                  <p className="leading-relaxed">{analysisResult.summary}</p>
                </div>
              </div>

              {/* Keywords */}
              <div className="mb-6">
                <h3 className="text-lg font-medium mb-3">🏷️ Key Terms & Concepts</h3>
                <div className="flex flex-wrap gap-2">
                  {analysisResult.keywords.map((keyword, index) => (
                    <span 
                      key={index}
                      className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium border border-primary/20"
                    >
                      {keyword}
                    </span>
                  ))}
                </div>
              </div>

              {/* Main Argument */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-medium">💡 Main Argument & Thesis</h3>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => copyToClipboard(analysisResult.mainArgument)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
                <div className="p-4 bg-muted rounded-lg">
                  <p className="leading-relaxed">{analysisResult.mainArgument}</p>
                </div>
              </div>

              {/* Debug Info (if available) */}
              {analysisResult.debug_info && (
                <div className="mb-6">
                  <h3 className="text-lg font-medium mb-3">🔧 Processing Details</h3>
                  <div className="p-4 bg-muted rounded-lg">
                    <pre className="text-xs text-muted-foreground whitespace-pre-wrap">
                      {JSON.stringify(analysisResult.debug_info, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Chat Interface */}
          <div className="border-t border-border">
            <ChatInterface
              messages={chatMessages}
              inputMessage={inputMessage}
              setInputMessage={setInputMessage}
              onSendMessage={handleSendMessage}
            />
          </div>
        </div>
      </div>
    </div>
  )
}