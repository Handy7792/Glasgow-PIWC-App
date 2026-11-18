import fs from 'fs';
import path from 'path';

const uploadsDir = fs.existsSync(path.join(process.cwd(), 'uploads'))
  ? path.join(process.cwd(), 'uploads')
  : fs.existsSync(path.join(process.cwd(), 'apps', 'backend', 'uploads'))
    ? path.join(process.cwd(), 'apps', 'backend', 'uploads')
    : path.join(__dirname, '..', '..', 'uploads');

const unlinkFile = (file: string) => {
  const filePath = path.join(uploadsDir, file);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

export default unlinkFile;
