import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { message, context } = await request.json()

    if (!message) {
      return NextResponse.json({ error: "No message provided" }, { status: 400 })
    }

    // Simulate AI chat response processing
    await new Promise((resolve) => setTimeout(resolve, 1000))

    // Mock chat responses based on common crypto questions
    const responses = [
      "Based on the document analysis, this appears to be discussing the fundamental principles of blockchain technology and decentralized consensus mechanisms.",
      "The key innovation here is the use of proof-of-work to solve the Byzantine Generals Problem in a distributed network without requiring trusted intermediaries.",
      "This concept laid the foundation for modern cryptocurrency systems by demonstrating how digital scarcity can be achieved through cryptographic methods.",
      "The economic incentives described here create a self-sustaining network where participants are rewarded for maintaining the system's security and integrity.",
      "This represents a paradigm shift from traditional financial systems that rely on centralized authorities to validate and process transactions.",
    ]

    const randomResponse = responses[Math.floor(Math.random() * responses.length)]

    return NextResponse.json({
      success: true,
      response: randomResponse,
    })
  } catch (error) {
    console.error("Chat error:", error)
    return NextResponse.json({ error: "Chat failed" }, { status: 500 })
  }
}
