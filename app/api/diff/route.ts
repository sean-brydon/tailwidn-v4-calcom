import { NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import { join } from 'path'
import { PNG } from 'pngjs'
import pixelmatch from 'pixelmatch'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const path = searchParams.get('path')

    if (!path) {
      return NextResponse.json(
        { error: 'Path parameter is required' },
        { status: 400 }
      )
    }

    const v4Path = join(process.cwd(), 'v4', path)
    const mainPath = join(process.cwd(), 'main', path)

    // Read both images
    const [v4Buffer, mainBuffer] = await Promise.all([
      readFile(v4Path),
      readFile(mainPath),
    ])

    // Parse PNG images
    const v4Img = PNG.sync.read(v4Buffer)
    const mainImg = PNG.sync.read(mainBuffer)

    // Ensure both images have the same dimensions
    if (v4Img.width !== mainImg.width || v4Img.height !== mainImg.height) {
      return NextResponse.json({
        error: 'Images have different dimensions',
        v4Dimensions: { width: v4Img.width, height: v4Img.height },
        mainDimensions: { width: mainImg.width, height: mainImg.height },
      })
    }

    // Create diff image
    const diff = new PNG({ width: v4Img.width, height: v4Img.height })
    const numDiffPixels = pixelmatch(
      v4Img.data,
      mainImg.data,
      diff.data,
      v4Img.width,
      v4Img.height,
      {
        threshold: 0.1,
      }
    )

    const totalPixels = v4Img.width * v4Img.height
    const diffPercentage = (numDiffPixels / totalPixels) * 100

    // Convert diff image to base64
    const diffBuffer = PNG.sync.write(diff)
    const diffBase64 = `data:image/png;base64,${diffBuffer.toString('base64')}`

    return NextResponse.json({
      diffPixels: numDiffPixels,
      totalPixels,
      diffPercentage: diffPercentage.toFixed(2),
      diffImage: diffBase64,
      dimensions: {
        width: v4Img.width,
        height: v4Img.height,
      },
    })
  } catch (error) {
    console.error('Error calculating diff:', error)
    return NextResponse.json(
      { error: 'Failed to calculate diff' },
      { status: 500 }
    )
  }
}

