
import React, { useState, useRef } from 'react';
import { editImage } from '../services/geminiService';
import { fileToBase64 } from '../utils/image';
import Button from './shared/Button';
import Spinner from './shared/Spinner';
import Card from './shared/Card';
import { ImageIcon } from './icons';

const ImageEditor: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [originalImageFile, setOriginalImageFile] = useState<File | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setOriginalImageFile(file);
      setOriginalImage(URL.createObjectURL(file));
      setEditedImage(null);
      setError(null);
    }
  };

  const handleSubmit = async () => {
    if (!originalImageFile || !prompt) {
      setError("Please upload an image and provide an editing prompt.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setEditedImage(null);
    try {
      const base64Data = await fileToBase64(originalImageFile);
      const result = await editImage(base64Data, originalImageFile.type, prompt);
      if (result) {
        setEditedImage(`data:image/png;base64,${result}`);
      } else {
        setError("Failed to edit the image. The API returned no result.");
      }
    } catch (err) {
      setError("An error occurred while editing the image.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-4xl font-bold text-white">AI Image Studio</h1>
        <p className="text-lg text-gray-400 mt-2">Edit images with simple text commands using Gemini.</p>
      </header>
      
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div 
                className="w-full h-80 bg-gray-700 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-500 cursor-pointer hover:border-indigo-500 transition-colors"
                onClick={() => fileInputRef.current?.click()}
            >
                {originalImage ? (
                    <img src={originalImage} alt="Original" className="max-w-full max-h-full object-contain rounded-lg"/>
                ) : (
                    <div className="text-center text-gray-400">
                        <ImageIcon className="w-16 h-16 mx-auto"/>
                        <p>Click to upload an image</p>
                    </div>
                )}
                 <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    className="hidden"
                    accept="image/png, image/jpeg"
                />
            </div>

            <div className="space-y-4">
                <h3 className="text-xl font-semibold">Editing Prompt</h3>
                <textarea
                    rows={3}
                    className="w-full bg-gray-700 border-gray-600 rounded-md p-3 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="e.g., 'Add a retro filter' or 'Remove the person in the background'"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    disabled={!originalImage}
                />
                <Button onClick={handleSubmit} disabled={isLoading || !prompt || !originalImage} className="w-full">
                    {isLoading ? <Spinner /> : 'Generate Edit'}
                </Button>
            </div>
        </div>
      </Card>
        
        {error && <div className="bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded-md">{error}</div>}

        {(isLoading || editedImage) && (
            <Card>
                <h2 className="text-2xl font-bold mb-4">Result</h2>
                <div className="w-full h-96 bg-gray-700 rounded-lg flex items-center justify-center">
                {isLoading ? (
                    <div className="text-center">
                        <Spinner />
                        <p className="mt-2 text-gray-300">AI is working its magic...</p>
                    </div>
                ) : editedImage ? (
                    <img src={editedImage} alt="Edited" className="max-w-full max-h-full object-contain rounded-lg" />
                ) : null}
                </div>
            </Card>
        )}
    </div>
  );
};

export default ImageEditor;
