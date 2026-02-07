import { createCanvas, registerFont } from '@napi-rs/canvas';
import { createServiceClient } from '@/lib/supabase/server';
import type { ImagePlan } from '@/lib/types';

const WIDTH = 1080;
const HEIGHT = 1080;

interface RenderOptions {
  headline: string;
  bullets: string[];
  cta: string;
  productName?: string;
  footer?: string;
  whatsappNumber?: string;
  websiteUrl?: string;
}

export async function renderPostImage(options: RenderOptions): Promise<Buffer> {
  const {
    headline,
    bullets,
    cta,
    productName,
    footer,
    whatsappNumber = '+211929385157',
    websiteUrl = 'jambisystems.com',
  } = options;

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  // Background gradient (Blue tech style)
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, '#0a1628');
  gradient.addColorStop(0.5, '#1a365d');
  gradient.addColorStop(1, '#0d2137');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Add subtle grid pattern
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.1)';
  ctx.lineWidth = 1;
  for (let i = 0; i < WIDTH; i += 40) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, HEIGHT);
    ctx.stroke();
  }
  for (let i = 0; i < HEIGHT; i += 40) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(WIDTH, i);
    ctx.stroke();
  }

  // Decorative circles
  ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
  ctx.beginPath();
  ctx.arc(WIDTH - 100, 100, 200, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.fillStyle = 'rgba(96, 165, 250, 0.05)';
  ctx.beginPath();
  ctx.arc(100, HEIGHT - 100, 150, 0, Math.PI * 2);
  ctx.fill();

  // Jambi Systems logo area
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(60, 60, 60, 60);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 32px Arial';
  ctx.fillText('JM', 70, 105);

  // Product name badge
  if (productName) {
    ctx.fillStyle = 'rgba(59, 130, 246, 0.3)';
    const productWidth = ctx.measureText(productName).width + 40;
    roundRect(ctx, 140, 65, productWidth, 50, 25);
    ctx.fill();
    
    ctx.fillStyle = '#60a5fa';
    ctx.font = '24px Arial';
    ctx.fillText(productName, 160, 98);
  }

  // Main headline
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px Arial';
  const headlineLines = wrapText(ctx, headline, WIDTH - 120, 64);
  let y = 220;
  for (const line of headlineLines) {
    ctx.fillText(line, 60, y);
    y += 80;
  }

  // Bullets
  if (bullets.length > 0) {
    y += 40;
    ctx.font = '36px Arial';
    
    for (const bullet of bullets) {
      // Bullet point
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.arc(80, y - 12, 12, 0, Math.PI * 2);
      ctx.fill();
      
      // Checkmark
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px Arial';
      ctx.fillText('✓', 72, y - 5);
      
      // Bullet text
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '36px Arial';
      ctx.fillText(bullet, 110, y);
      y += 60;
    }
  }

  // CTA Section
  y = HEIGHT - 280;
  
  // CTA background
  ctx.fillStyle = '#3b82f6';
  roundRect(ctx, 60, y, WIDTH - 120, 100, 20);
  ctx.fill();
  
  // CTA text
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(cta, WIDTH / 2, y + 62);
  ctx.textAlign = 'left';

  // Contact info
  y += 130;
  ctx.fillStyle = '#94a3b8';
  ctx.font = '28px Arial';
  
  // WhatsApp
  ctx.fillStyle = '#25d366';
  ctx.fillText('📱', 60, y);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(whatsappNumber, 110, y);
  
  // Website
  ctx.fillStyle = '#3b82f6';
  ctx.fillText('🌐', WIDTH / 2, y);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(websiteUrl, WIDTH / 2 + 50, y);

  // Footer
  y = HEIGHT - 50;
  ctx.fillStyle = '#64748b';
  ctx.font = '24px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(footer || 'Jambi Systems - Simple Solutions for African Businesses', WIDTH / 2, y);

  return canvas.toBuffer('image/png');
}

function wrapText(ctx: any, text: string, maxWidth: number, fontSize: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const metrics = ctx.measureText(testLine);
    
    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  
  if (currentLine) {
    lines.push(currentLine);
  }
  
  return lines.slice(0, 3); // Max 3 lines
}

function roundRect(ctx: any, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function uploadToStorage(
  buffer: Buffer,
  orgId: string,
  filename: string
): Promise<string> {
  const supabase = createServiceClient();
  
  const path = `${orgId}/posts/${filename}`;
  
  const { error } = await supabase.storage
    .from('images')
    .upload(path, buffer, {
      contentType: 'image/png',
      upsert: true,
    });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  const { data: { publicUrl } } = supabase.storage
    .from('images')
    .getPublicUrl(path);

  return publicUrl;
}

export async function createPostImage(
  orgId: string,
  imagePlan: ImagePlan,
  founderProfile?: any
): Promise<string> {
  const buffer = await renderPostImage({
    headline: imagePlan.headline,
    bullets: imagePlan.bullets || [],
    cta: imagePlan.cta || 'Contact Us Today!',
    productName: imagePlan.productName,
    footer: imagePlan.footer,
    whatsappNumber: founderProfile?.whatsapp_number || '+211929385157',
    websiteUrl: founderProfile?.main_site_url || 'jambisystems.com',
  });

  const filename = `post-${Date.now()}.png`;
  const url = await uploadToStorage(buffer, orgId, filename);
  
  return url;
}
