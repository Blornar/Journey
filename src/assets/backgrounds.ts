export async function loadBackgrounds(): Promise<HTMLImageElement[]> {
  const paths = ['/assets/backgrounds/strip1.png', '/assets/backgrounds/strip2.png', '/assets/backgrounds/strip3.png'];
  try {
    const images = await Promise.all(
      paths.map(
        (path) =>
          new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error(`Failed to load ${path}`));
            img.src = path;
          }),
      ),
    );
    return images;
  } catch (err) {
    console.warn('Background assets missing, continuing without parallax.', err);
    return [];
  }
}
