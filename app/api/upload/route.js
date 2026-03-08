import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('image');

    if (!file) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    const apiKey = process.env.FREEIMAGE_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'Image upload not configured' }, { status: 500 });
    }

    const uploadForm = new FormData();
    uploadForm.append('key', apiKey);
    uploadForm.append('source', file);
    uploadForm.append('format', 'json');

    const response = await fetch('https://freeimage.host/api/1/upload', {
      method: 'POST',
      body: uploadForm,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('FreeImage upload error:', errorText);
      return NextResponse.json({ error: 'Image upload failed' }, { status: 500 });
    }

    const data = await response.json();

    if (!data.image || !data.image.url) {
      return NextResponse.json({ error: 'Invalid response from image host' }, { status: 500 });
    }

    return NextResponse.json({ url: data.image.url });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Failed to upload image' }, { status: 500 });
  }
}
