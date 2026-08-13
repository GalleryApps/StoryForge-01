import { jsPDF } from 'jspdf';
import { BookDocument, PdfExportSettings } from '../types';

export interface ExportProgress {
  stage: string;
  percent: number;
}

export const PAGE_SIZE_DIMENSIONS: Record<string, [number, number]> = {
  'A4': [210, 297],
  'A5': [148, 210],
  'Letter': [215.9, 279.4],
  '6x9': [152.4, 228.6],
  'Square': [200, 200],
  'Comic': [170, 260],
  'Custom': [152.4, 228.6],
};

/**
 * Sanitize filename to avoid invalid OS characters
 */
export function sanitizeFilename(raw: string): string {
  return raw
    .replace(/[<>:"/\\|?*]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '') || 'StoryForge_Book';
}

/**
 * Helper to safely load image dimensions and data URL for jsPDF
 */
async function getLoadedImageData(url: string): Promise<{ dataUrl: string; width: number; height: number; format: string } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        resolve({ dataUrl, width: canvas.width, height: canvas.height, format: 'JPEG' });
      } catch (e) {
        console.warn('Canvas export failed for image:', e);
        resolve(null);
      }
    };
    img.onerror = () => {
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Generate a complete, professionally published PDF Book from structured BookDocument
 */
export async function generateBookPdf(
  book: BookDocument,
  settings: PdfExportSettings,
  onProgress?: (progress: ExportProgress) => void
): Promise<{ blob: Blob; url: string; filename: string }> {
  const updateProgress = (stage: string, percent: number) => {
    if (onProgress) onProgress({ stage, percent });
  };

  updateProgress('Preparing book...', 5);

  const [defaultWidth, defaultHeight] = PAGE_SIZE_DIMENSIONS[settings.pageSize] || PAGE_SIZE_DIMENSIONS['6x9'];
  const widthMm = settings.pageSize === 'Custom' && settings.customWidthMm ? settings.customWidthMm : defaultWidth;
  const heightMm = settings.pageSize === 'Custom' && settings.customHeightMm ? settings.customHeightMm : defaultHeight;
  
  const orientation = settings.orientation === 'landscape' ? 'l' : 'p';
  const finalWidth = orientation === 'l' ? Math.max(widthMm, heightMm) : Math.min(widthMm, heightMm);
  const finalHeight = orientation === 'l' ? Math.min(widthMm, heightMm) : Math.max(widthMm, heightMm);

  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: [finalWidth, finalHeight],
    compress: true,
  });

  const margins = {
    top: settings.marginTopMm || 18,
    bottom: settings.marginBottomMm || 18,
    left: settings.marginLeftMm || 18,
    right: settings.marginRightMm || 18,
  };

  const printableWidth = finalWidth - margins.left - margins.right;
  const printableHeight = finalHeight - margins.top - margins.bottom;

  let currentPageNumber = 0;
  const tocEntries: { title: string; subtitle?: string; page: number }[] = [];

  // Helper to add headers and footers
  const addPageHeaderFooter = (pageIndex: number, chapterTitle?: string) => {
    if (pageIndex <= 1) return; // Skip cover and title page
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(150, 150, 150);

    // Running Top Header
    if (chapterTitle && pageIndex > 3) {
      const isEven = pageIndex % 2 === 0;
      const headerText = isEven ? book.title.toUpperCase() : chapterTitle.toUpperCase();
      const textX = isEven ? margins.left : finalWidth - margins.right;
      const align = isEven ? 'left' : 'right';
      doc.text(headerText, textX, margins.top - 7, { align });
      doc.setDrawColor(220, 220, 220);
      doc.setLineWidth(0.2);
      doc.line(margins.left, margins.top - 4, finalWidth - margins.right, margins.top - 4);
    }

    // Running Bottom Page Number
    if (settings.pageNumbering !== 'none') {
      const pageStr = `${pageIndex}`;
      let numX = finalWidth / 2;
      let align: 'center' | 'left' | 'right' = 'center';

      if (settings.pageNumbering === 'bottom_outside') {
        const isEven = pageIndex % 2 === 0;
        numX = isEven ? margins.left : finalWidth - margins.right;
        align = isEven ? 'left' : 'right';
      }

      doc.text(pageStr, numX, finalHeight - margins.bottom + 8, { align });
    }
  };

  // 1. COVER PAGE
  updateProgress('Rendering cover artwork...', 15);
  if (settings.includeCover) {
    currentPageNumber++;
    // Background fill
    doc.setFillColor(18, 24, 38);
    doc.rect(0, 0, finalWidth, finalHeight, 'F');

    // Check for cover image
    if (book.cover.bgImageUrl || book.cover.customCoverDataUrl) {
      const coverImg = await getLoadedImageData(book.cover.customCoverDataUrl || book.cover.bgImageUrl!);
      if (coverImg) {
        try {
          doc.addImage(coverImg.dataUrl, 'JPEG', 0, 0, finalWidth, finalHeight, undefined, 'FAST');
          // Dark overlay for readability
          doc.setFillColor(0, 0, 0);
          (doc as any).saveGraphicsState?.();
          doc.rect(0, 0, finalWidth, finalHeight, 'F');
        } catch (e) {
          console.warn('Cover image render error:', e);
        }
      }
    }

    // Cover Decorative Frame
    doc.setDrawColor(217, 119, 6);
    doc.setLineWidth(0.8);
    doc.rect(8, 8, finalWidth - 16, finalHeight - 16);
    doc.setLineWidth(0.3);
    doc.rect(10.5, 10.5, finalWidth - 21, finalHeight - 21);

    // Book Title on Cover
    doc.setTextColor(255, 255, 255);
    doc.setFont('times', 'bold');
    doc.setFontSize(26);
    const titleLines = doc.splitTextToSize(book.title.toUpperCase(), finalWidth - 36);
    doc.text(titleLines, finalWidth / 2, finalHeight * 0.28, { align: 'center' });

    // Subtitle
    if (book.subtitle) {
      doc.setFont('times', 'italic');
      doc.setFontSize(13);
      doc.setTextColor(220, 220, 230);
      const subLines = doc.splitTextToSize(book.subtitle, finalWidth - 40);
      doc.text(subLines, finalWidth / 2, finalHeight * 0.38, { align: 'center' });
    }

    // Volume Badge
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(217, 119, 6);
    doc.text(`VOLUME ${book.volume || 1} • ${book.genre?.toUpperCase() || 'FICTION'}`, finalWidth / 2, finalHeight * 0.48, { align: 'center' });

    // Author
    doc.setFont('times', 'normal');
    doc.setFontSize(16);
    doc.setTextColor(245, 245, 245);
    doc.text(book.author.toUpperCase(), finalWidth / 2, finalHeight * 0.82, { align: 'center' });

    // Imprint
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(160, 160, 170);
    doc.text('STORYFORGE PUBLISHING EDITIONS', finalWidth / 2, finalHeight * 0.90, { align: 'center' });
  }

  // 2. TITLE PAGE & FRONT MATTER
  updateProgress('Formatting front matter & copyright...', 25);
  if (book.frontMatter.titlePage) {
    doc.addPage([finalWidth, finalHeight], orientation);
    currentPageNumber++;

    doc.setTextColor(20, 20, 20);
    doc.setFont('times', 'bold');
    doc.setFontSize(24);
    doc.text(book.title.toUpperCase(), finalWidth / 2, finalHeight * 0.30, { align: 'center' });

    if (book.subtitle) {
      doc.setFont('times', 'italic');
      doc.setFontSize(13);
      doc.setTextColor(80, 80, 80);
      doc.text(book.subtitle, finalWidth / 2, finalHeight * 0.38, { align: 'center' });
    }

    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.4);
    doc.line(finalWidth * 0.35, finalHeight * 0.44, finalWidth * 0.65, finalHeight * 0.44);

    doc.setFont('times', 'normal');
    doc.setFontSize(15);
    doc.setTextColor(30, 30, 30);
    doc.text(book.author, finalWidth / 2, finalHeight * 0.52, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(110, 110, 110);
    doc.text(`Volume ${book.volume || 1} • First Digital Edition`, finalWidth / 2, finalHeight * 0.85, { align: 'center' });
    doc.text(book.frontMatter.publisherName || 'StoryForge Studio Press', finalWidth / 2, finalHeight * 0.89, { align: 'center' });
  }

  // COPYRIGHT PAGE
  if (book.frontMatter.copyrightPage) {
    doc.addPage([finalWidth, finalHeight], orientation);
    currentPageNumber++;

    doc.setFont('times', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(80, 80, 80);

    const cpLines = [
      `${book.title}`,
      book.subtitle ? `${book.subtitle}` : '',
      `Copyright © ${book.frontMatter.copyrightYear || new Date().getFullYear()} by ${book.author}`,
      'All rights reserved. No part of this publication may be reproduced, distributed,',
      'or transmitted in any form or by any means without the prior written permission.',
      '',
      `Published by ${book.frontMatter.publisherName || 'StoryForge Studio Press'}`,
      book.frontMatter.isbn ? `ISBN: ${book.frontMatter.isbn}` : 'First Digital Edition',
      '',
      `Typeset in ${book.typography.bodyText.family} and ${book.typography.chapterHeadings.family}`,
      'Illustrations and layout orchestrated via StoryForge Studio.',
      'Printed and bound in the Digital Ether.'
    ].filter(Boolean);

    doc.text(cpLines, margins.left, finalHeight * 0.65);
  }

  // DEDICATION & EPIGRAPH
  if (book.frontMatter.dedication || book.frontMatter.epigraph) {
    doc.addPage([finalWidth, finalHeight], orientation);
    currentPageNumber++;

    if (book.frontMatter.dedication) {
      doc.setFont('times', 'italic');
      doc.setFontSize(11);
      doc.setTextColor(40, 40, 40);
      const dedLines = doc.splitTextToSize(book.frontMatter.dedication, printableWidth * 0.75);
      doc.text(dedLines, finalWidth / 2, finalHeight * 0.38, { align: 'center' });
    }

    if (book.frontMatter.epigraph) {
      doc.setFont('times', 'italic');
      doc.setFontSize(10.5);
      doc.setTextColor(40, 40, 40);
      const epiLines = doc.splitTextToSize(`"${book.frontMatter.epigraph}"`, printableWidth * 0.70);
      doc.text(epiLines, finalWidth / 2, finalHeight * 0.58, { align: 'center' });

      if (book.frontMatter.epigraphAuthor) {
        doc.setFont('times', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(90, 90, 90);
        doc.text(`— ${book.frontMatter.epigraphAuthor}`, finalWidth / 2 + 20, finalHeight * 0.65, { align: 'center' });
      }
    }
  }

  // 3. CHAPTERS AND SCENES
  updateProgress('Rendering chapters & typesetting pages...', 40);

  const totalChapters = book.chapters.length;

  for (let chIdx = 0; chIdx < totalChapters; chIdx++) {
    const chapter = book.chapters[chIdx];
    const chapterPercent = 40 + Math.floor(((chIdx + 1) / totalChapters) * 45);
    updateProgress(`Typesetting Chapter ${chapter.number}: ${chapter.title}...`, chapterPercent);

    // Each Chapter starts on a fresh page
    doc.addPage([finalWidth, finalHeight], orientation);
    currentPageNumber++;

    // Record for Table of Contents
    tocEntries.push({
      title: `Chapter ${chapter.number}: ${chapter.title}`,
      subtitle: chapter.subtitle,
      page: currentPageNumber,
    });

    let cursorY = margins.top + 10;

    // Chapter Number
    if (settings.chapterNumbering) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(180, 83, 9); // amber tone
      doc.text(`CHAPTER ${chapter.number}`, finalWidth / 2, cursorY, { align: 'center' });
      cursorY += 7;
    }

    // Chapter Title
    doc.setFont('times', 'bold');
    doc.setFontSize(19);
    doc.setTextColor(17, 24, 39);
    const chTitleLines = doc.splitTextToSize(chapter.title.toUpperCase(), printableWidth);
    doc.text(chTitleLines, finalWidth / 2, cursorY, { align: 'center' });
    cursorY += chTitleLines.length * 8 + 4;

    // Decorative rule
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.3);
    doc.line(finalWidth * 0.4, cursorY, finalWidth * 0.6, cursorY);
    cursorY += 10;

    addPageHeaderFooter(currentPageNumber, `Chapter ${chapter.number}: ${chapter.title}`);

    // Render scenes & elements inside the chapter
    for (const scene of chapter.scenes) {
      for (const page of scene.pages) {
        for (const element of page.elements) {
          // Check page break needed
          if (cursorY > finalHeight - margins.bottom - 15) {
            doc.addPage([finalWidth, finalHeight], orientation);
            currentPageNumber++;
            cursorY = margins.top;
            addPageHeaderFooter(currentPageNumber, `Chapter ${chapter.number}: ${chapter.title}`);
          }

          // 1. Heading Element
          if (element.type === 'heading') {
            doc.setFont('times', 'bold');
            doc.setFontSize(14);
            doc.setTextColor(17, 24, 39);
            cursorY += 4;
            const hLines = doc.splitTextToSize(element.content, printableWidth);
            doc.text(hLines, margins.left, cursorY);
            cursorY += hLines.length * 6 + 3;
          }

          // 2. Paragraph Element
          else if (element.type === 'paragraph') {
            doc.setFont('times', 'normal');
            doc.setFontSize(book.typography.bodyText.sizePt || 11);
            doc.setTextColor(31, 41, 55);

            const pLines = doc.splitTextToSize(element.content, printableWidth);
            for (let li = 0; li < pLines.length; li++) {
              if (cursorY > finalHeight - margins.bottom - 8) {
                doc.addPage([finalWidth, finalHeight], orientation);
                currentPageNumber++;
                cursorY = margins.top;
                addPageHeaderFooter(currentPageNumber, `Chapter ${chapter.number}: ${chapter.title}`);
                doc.setFont('times', 'normal');
                doc.setFontSize(book.typography.bodyText.sizePt || 11);
                doc.setTextColor(31, 41, 55);
              }
              const indent = li === 0 ? (book.typography.paragraphIndent || 4) : 0;
              doc.text(pLines[li], margins.left + indent, cursorY);
              cursorY += 5.2;
            }
            cursorY += (book.typography.paragraphSpacing || 3);
          }

          // 3. Dialogue Element
          else if (element.type === 'dialogue') {
            doc.setFont('times', 'normal');
            doc.setFontSize(book.typography.dialogue.sizePt || 11);
            doc.setTextColor(17, 24, 39);

            const speakerPrefix = element.speaker ? `${element.speaker.toUpperCase()}: ` : '';
            const dialogueText = `${speakerPrefix}"${element.content}"`;
            const dLines = doc.splitTextToSize(dialogueText, printableWidth - 4);

            for (const line of dLines) {
              if (cursorY > finalHeight - margins.bottom - 8) {
                doc.addPage([finalWidth, finalHeight], orientation);
                currentPageNumber++;
                cursorY = margins.top;
                addPageHeaderFooter(currentPageNumber, `Chapter ${chapter.number}: ${chapter.title}`);
                doc.setFont('times', 'normal');
                doc.setFontSize(book.typography.dialogue.sizePt || 11);
                doc.setTextColor(17, 24, 39);
              }
              doc.text(line, margins.left + 4, cursorY);
              cursorY += 5.2;
            }
            cursorY += 2;
          }

          // 4. Illustration Element
          else if (element.type === 'illustration' && element.imageUrl) {
            const imgData = await getLoadedImageData(element.imageUrl);
            if (imgData) {
              const maxImgWidth = printableWidth;
              const maxImgHeight = printableHeight * 0.45;
              const aspect = imgData.width / imgData.height;
              let targetW = maxImgWidth;
              let targetH = targetW / aspect;

              if (targetH > maxImgHeight) {
                targetH = maxImgHeight;
                targetW = targetH * aspect;
              }

              if (cursorY + targetH > finalHeight - margins.bottom - 10) {
                doc.addPage([finalWidth, finalHeight], orientation);
                currentPageNumber++;
                cursorY = margins.top;
                addPageHeaderFooter(currentPageNumber, `Chapter ${chapter.number}: ${chapter.title}`);
              }

              const imgX = margins.left + (printableWidth - targetW) / 2;
              try {
                doc.addImage(imgData.dataUrl, 'JPEG', imgX, cursorY, targetW, targetH, undefined, 'FAST');
                doc.setDrawColor(210, 210, 210);
                doc.setLineWidth(0.2);
                doc.rect(imgX, cursorY, targetW, targetH);
                cursorY += targetH + 3;

                // Caption if exists
                if (element.content) {
                  doc.setFont('times', 'italic');
                  doc.setFontSize(8.5);
                  doc.setTextColor(100, 100, 100);
                  const capLines = doc.splitTextToSize(element.content, targetW);
                  doc.text(capLines, finalWidth / 2, cursorY, { align: 'center' });
                  cursorY += capLines.length * 4 + 4;
                }
              } catch (e) {
                console.warn('Illustration rendering error in PDF:', e);
              }
            }
          }

          // 5. Exercise / Callout / Autopsy Box Element
          else if (element.type === 'exercise_box' || element.calloutType) {
            cursorY += 3;
            const boxPadding = 4;
            const contentWidth = printableWidth - boxPadding * 2;
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9.5);
            const boxLines = doc.splitTextToSize(element.content, contentWidth);
            const boxHeight = boxLines.length * 4.8 + boxPadding * 2 + 6;

            if (cursorY + boxHeight > finalHeight - margins.bottom) {
              doc.addPage([finalWidth, finalHeight], orientation);
              currentPageNumber++;
              cursorY = margins.top;
              addPageHeaderFooter(currentPageNumber, `Chapter ${chapter.number}: ${chapter.title}`);
            }

            // Shaded Callout Box
            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(203, 213, 225);
            doc.setLineWidth(0.4);
            doc.roundedRect(margins.left, cursorY, printableWidth, boxHeight, 2, 2, 'FD');

            // Badge Header
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.5);
            doc.setTextColor(2, 132, 199);
            const label = element.calloutType ? element.calloutType.toUpperCase() : 'EXERCISE / CRAFT NOTE';
            doc.text(label, margins.left + boxPadding, cursorY + boxPadding + 3);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(51, 65, 85);
            doc.text(boxLines, margins.left + boxPadding, cursorY + boxPadding + 8);

            cursorY += boxHeight + 4;
          }

          // 6. Scene Break Divider
          else if (element.type === 'scene_break') {
            cursorY += 4;
            doc.setFont('times', 'normal');
            doc.setFontSize(12);
            doc.setTextColor(150, 150, 150);
            doc.text('*   *   *', finalWidth / 2, cursorY, { align: 'center' });
            cursorY += 8;
          }
        }
      }
    }
  }

  // 4. END MATTER
  updateProgress('Rendering end matter & acknowledgments...', 90);
  if (book.endMatter.aboutAuthor || book.endMatter.acknowledgments) {
    doc.addPage([finalWidth, finalHeight], orientation);
    currentPageNumber++;
    let endCursorY = margins.top + 10;

    if (book.endMatter.aboutAuthor) {
      doc.setFont('times', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(17, 24, 39);
      doc.text('ABOUT THE AUTHOR', margins.left, endCursorY);
      endCursorY += 7;

      doc.setFont('times', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(55, 65, 81);
      const bioLines = doc.splitTextToSize(book.endMatter.aboutAuthor, printableWidth);
      doc.text(bioLines, margins.left, endCursorY);
      endCursorY += bioLines.length * 5 + 12;
    }

    if (book.endMatter.acknowledgments) {
      doc.setFont('times', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(17, 24, 39);
      doc.text('ACKNOWLEDGMENTS', margins.left, endCursorY);
      endCursorY += 7;

      doc.setFont('times', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(55, 65, 81);
      const ackLines = doc.splitTextToSize(book.endMatter.acknowledgments, printableWidth);
      doc.text(ackLines, margins.left, endCursorY);
    }
  }

  updateProgress('Creating final PDF package...', 96);
  const pdfBlob = doc.output('blob');
  const blobUrl = URL.createObjectURL(pdfBlob);

  const rawFilename = settings.filename || `${book.author}_${book.title}_Volume${book.volume || 1}`;
  const safeFilename = `${sanitizeFilename(rawFilename)}.pdf`;

  updateProgress('PDF READY', 100);

  return {
    blob: pdfBlob,
    url: blobUrl,
    filename: safeFilename,
  };
}
