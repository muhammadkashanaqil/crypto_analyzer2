import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    console.log('🚀 Starting content analysis...');
    
    const contentTypeHeader = request.headers.get('content-type') || '';
    
    let requestType: 'file' | 'url' = 'file';
    let file: File | null = null;
    let fileName = '';
    let contentType = '';
    let url = '';
    
    if (contentTypeHeader.includes('application/json')) {
      const body = await request.json();
      
      if (body.type === 'url' && body.url) {
        requestType = 'url';
        url = body.url;
        console.log('🌐 Processing URL analysis:', url);
      } else if (body.fileData && body.fileName) {
        requestType = 'file';
        const base64Data = body.fileData.split(',')[1] || body.fileData;
        const buffer = Buffer.from(base64Data, 'base64');
        file = new File([buffer], body.fileName, { type: body.contentType || 'application/octet-stream' });
        fileName = body.fileName;
        contentType = body.contentType || 'application/octet-stream';
        console.log('📁 Processing JSON file upload:', fileName);
      } else {
        return NextResponse.json({ error: "Invalid JSON request format" }, { status: 400 });
      }
    } else if (contentTypeHeader.includes('multipart/form-data')) {
      requestType = 'file';
      const formData = await request.formData();
      file = formData.get("file") as File;
      
      if (!file) {
        return NextResponse.json({ error: "No file provided in FormData" }, { status: 400 });
      }
      
      fileName = file.name;
      contentType = file.type;
      console.log('📁 Processing FormData file upload:', fileName);
    } else {
      return NextResponse.json({ error: "Unsupported content type" }, { status: 400 });
    }

    if (requestType === 'file' && !file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (requestType === 'url' && !url) {
      return NextResponse.json({ error: "No URL provided" }, { status: 400 });
    }

    // Use the correct webhook URL
    const n8nWebhookUrl = 'https://frostoscar440.app.n8n.cloud/webhook/analyze-crypto-file';
    console.log('📤 Sending to n8n webhook:', n8nWebhookUrl);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
      let response: Response;

      if (requestType === 'url') {
        response = await fetch(n8nWebhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest'
          },
          body: JSON.stringify({
            url: url,
            type: 'url',
            timestamp: new Date().toISOString()
          }),
          signal: controller.signal
        });
      } else {
        const n8nFormData = new FormData();
        n8nFormData.append('file', file!);
        n8nFormData.append('fileName', fileName);
        n8nFormData.append('contentType', contentType);
        n8nFormData.append('fileSize', file!.size.toString());
        n8nFormData.append('timestamp', new Date().toISOString());

        response = await fetch(n8nWebhookUrl, {
          method: 'POST',
          body: n8nFormData,
          signal: controller.signal
        });
      }

      clearTimeout(timeoutId);
      console.log('📡 n8n response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ n8n webhook error:', errorText);
        return NextResponse.json({ 
          error: `n8n workflow failed: ${response.status} ${response.statusText}`,
          details: errorText
        }, { status: 500 });
      }

      const n8nResult = await response.json();
      
      // *** ENHANCED DEBUG LOGGING ***
      console.log('🔍 ============= N8N RESPONSE DEBUG =============');
      console.log('📊 Raw n8n response:', JSON.stringify(n8nResult, null, 2));
      console.log('🏷️ Available fields:', Object.keys(n8nResult));
      console.log('🔍 Field types:');
      Object.entries(n8nResult).forEach(([key, value]) => {
        console.log(`  • ${key}: ${typeof value} = ${JSON.stringify(value)?.substring(0, 100) || 'undefined'}${JSON.stringify(value)?.length > 100 ? '...' : ''}`);
      });
      console.log('🔍 =====================================');

      // Check what n8n actually returned
      if (!n8nResult || typeof n8nResult !== 'object') {
        console.log('❌ n8n returned invalid data type:', typeof n8nResult);
        return NextResponse.json({ 
          error: 'n8n returned invalid response',
          received: typeof n8nResult,
          data: n8nResult
        }, { status: 500 });
      }

      // Try to find the fields with more flexible search
      let foundSummary = null;
      let foundMainArgument = null;
      let foundKeywords = null;

      // Search for summary
      for (const key of ['summary', 'Summary', 'SUMMARY', 'text', 'content', 'description']) {
        if (n8nResult[key] && typeof n8nResult[key] === 'string' && n8nResult[key].length > 10) {
          foundSummary = n8nResult[key];
          console.log('✅ Found summary in field:', key);
          break;
        }
      }

      // Search for main argument
      for (const key of ['main_argument', 'mainArgument', 'Main_Argument', 'argument', 'thesis', 'conclusion']) {
        if (n8nResult[key] && typeof n8nResult[key] === 'string' && n8nResult[key].length > 10) {
          foundMainArgument = n8nResult[key];
          console.log('✅ Found main argument in field:', key);
          break;
        }
      }

      // Search for keywords
      for (const key of ['keywords', 'Keywords', 'KEYWORDS', 'tags', 'terms']) {
        if (n8nResult[key]) {
          foundKeywords = n8nResult[key];
          console.log('✅ Found keywords in field:', key, 'Type:', typeof foundKeywords);
          break;
        }
      }

      console.log('🔍 Search results:');
      console.log('  Summary found:', !!foundSummary, foundSummary ? `(${foundSummary.length} chars)` : '');
      console.log('  Main argument found:', !!foundMainArgument, foundMainArgument ? `(${foundMainArgument.length} chars)` : '');
      console.log('  Keywords found:', !!foundKeywords, foundKeywords ? `(type: ${typeof foundKeywords})` : '');

      if (foundSummary && foundMainArgument && foundKeywords) {
        console.log('🎉 SUCCESS: Found all required fields from n8n!');
        
        // Process keywords
        let keywordsArray = [];
        if (Array.isArray(foundKeywords)) {
          keywordsArray = foundKeywords.filter(k => k && String(k).trim());
        } else if (typeof foundKeywords === 'string') {
          keywordsArray = foundKeywords.split(/[,;|]/).map(k => k.trim()).filter(k => k);
        } else {
          keywordsArray = ['Cryptocurrency', 'Blockchain', 'Web3', 'DeFi', 'Digital Assets'];
        }

        const analysisResult = {
          summary: String(foundSummary).trim(),
          keywords: keywordsArray,
          mainArgument: String(foundMainArgument).trim(),
          confidence: 0.95,
          fileType: requestType === 'url' ? 'URL' : contentType,
          fileName: requestType === 'url' ? (url.split('/').pop() || 'URL Content') : fileName,
          sourceUrl: requestType === 'url' ? url : null,
          analyzedAt: new Date().toISOString(),
          ai_model: n8nResult.ai_model || 'gemini-2.0-flash',
          file_size: n8nResult.file_size || (requestType === 'url' ? 'Unknown' : `${(file!.size / 1024 / 1024).toFixed(2)} MB`),
          content_length: n8nResult.content_length || foundSummary.length + foundMainArgument.length,
          processing_time: n8nResult.processing_time || new Date().toISOString(),
          debug_info: n8nResult.debug_info,
          requestType: requestType
        };

        console.log('✅ RETURNING REAL DATA FROM N8N:');
        console.log('  Summary length:', analysisResult.summary.length);
        console.log('  Keywords count:', analysisResult.keywords.length);
        console.log('  Main argument length:', analysisResult.mainArgument.length);

        return NextResponse.json({
          success: true,
          analysis: analysisResult,
          dataSource: 'n8n_real_data'
        });

      } else {
        // Return detailed error about what's missing
        console.log('❌ MISSING REQUIRED FIELDS FROM N8N');
        
        return NextResponse.json({
          error: "n8n response missing required analysis fields",
          debug: {
            hasValidResponse: !!n8nResult,
            responseType: typeof n8nResult,
            availableFields: Object.keys(n8nResult || {}),
            foundSummary: !!foundSummary,
            foundMainArgument: !!foundMainArgument,
            foundKeywords: !!foundKeywords,
            sampleResponse: n8nResult,
            message: "Check server logs for complete debug info"
          },
          requestType: requestType
        }, { status: 500 });
      }

    } catch (fetchError) {
      clearTimeout(timeoutId);
      console.log('❌ Fetch error:', fetchError);
      if (fetchError.name === 'AbortError') {
        return NextResponse.json({ 
          error: `Request timeout - n8n workflow took too long to respond`
        }, { status: 408 });
      }
      throw fetchError;
    }

  } catch (error) {
    console.error("❌ Analysis error:", error);
    return NextResponse.json({ 
      error: "Analysis failed", 
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}