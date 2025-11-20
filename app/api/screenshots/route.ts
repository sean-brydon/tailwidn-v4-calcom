import { NextResponse } from 'next/server'
import { readdir, stat } from 'fs/promises'
import { join } from 'path'

export async function GET() {
  try {
    const v4Dir = join(process.cwd(), 'v4')
    const mainDir = join(process.cwd(), 'main')

    // Get all PNG files from both directories
    const [v4Files, mainFiles] = await Promise.all([
      getPngFiles(v4Dir),
      getPngFiles(mainDir),
    ])

    // Find common files (files that exist in both directories)
    const commonFiles = v4Files.filter((file) => mainFiles.includes(file))

    return NextResponse.json({
      screenshots: commonFiles.map((file) => ({
        path: file,
        v4Path: `/v4/${file}`,
        mainPath: `/main/${file}`,
      })),
    })
  } catch (error) {
    console.error('Error reading screenshots:', error)
    return NextResponse.json(
      { error: 'Failed to read screenshots' },
      { status: 500 }
    )
  }
}

async function getPngFiles(dir: string): Promise<string[]> {
  try {
    const files = await readdir(dir)
    return files.filter((file) => file.endsWith('.png'))
  } catch (error) {
    // Directory might not exist or be empty
    return []
  }
}

