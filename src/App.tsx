import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { UploadCloud, Image as ImageIcon, Download, Loader2, Sparkles, Maximize2 } from "lucide-react";
import { generateMultipleCandidates } from "./services/geminiService";

// Declare aistudio types for TypeScript
declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export default function App() {
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [isWorkspace, setIsWorkspace] = useState(false);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio && window.aistudio.hasSelectedApiKey) {
        const has = await window.aistudio.hasSelectedApiKey();
        setHasKey(has);
      } else {
        // Fallback for local development if aistudio is not available
        setHasKey(true);
      }
    };
    checkKey();
  }, []);

  const handleStart = async () => {
    if (window.aistudio && window.aistudio.openSelectKey && !hasKey) {
      try {
        await window.aistudio.openSelectKey();
        // Assume success after opening dialog
        setHasKey(true);
        setIsWorkspace(true);
      } catch (error) {
        toast.error("Failed to select API key. Please try again.");
      }
    } else {
      setIsWorkspace(true);
    }
  };

  if (!isWorkspace) {
    return (
      <div className="min-h-screen bg-neutral-50 flex flex-col items-center justify-center p-4">
        <div className="max-w-3xl text-center space-y-8">
          <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-full mb-4">
            <Sparkles className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-neutral-900">
            AI Commerce Studio
          </h1>
          <p className="text-xl md:text-2xl text-neutral-600 max-w-2xl mx-auto">
            从实拍到大片只需 10 秒。上传商品实拍图，AI 智能去底并结合卖点生成高质感电商场景图。
          </p>
          <div className="pt-8">
            <Button size="lg" className="text-lg px-8 py-6 rounded-full" onClick={handleStart}>
              立即体验 (Start Now)
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-100 flex flex-col">
      <header className="bg-white border-b px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-primary" />
          <h1 className="text-xl font-bold tracking-tight">AI Commerce Studio</h1>
        </div>
        <Button variant="outline" size="sm" onClick={() => setIsWorkspace(false)}>
          返回首页
        </Button>
      </header>

      <main className="flex-1 p-6">
        <Workspace />
      </main>
      <Toaster />
    </div>
  );
}

function Workspace() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [category, setCategory] = useState("shoes");
  const [sellingPoint, setSellingPoint] = useState("");
  const [style, setStyle] = useState("minimalist");
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<string[]>([]);
  const [selectedResult, setSelectedResult] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!imageFile || !imagePreview) {
      toast.error("请先上传商品图片");
      return;
    }

    setIsGenerating(true);
    setResults([]);
    setSelectedResult(null);

    try {
      // Extract base64 data without the prefix
      const base64Data = imagePreview.split(',')[1];
      
      const generatedImages = await generateMultipleCandidates({
        imageBytes: base64Data,
        mimeType: imageFile.type,
        category,
        sellingPoint,
        style
      }, 4);

      setResults(generatedImages);
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "生成失败，请重试");
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadImage = (url: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-commerce-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-7xl mx-auto h-[calc(100vh-100px)]">
      {/* Left Panel: Configuration */}
      <Card className="lg:col-span-4 flex flex-col h-full overflow-hidden">
        <CardHeader>
          <CardTitle>工作台配置</CardTitle>
          <CardDescription>上传商品并设置生成参数</CardDescription>
        </CardHeader>
        <ScrollArea className="flex-1">
          <CardContent className="space-y-6">
            {/* Upload Area */}
            <div className="space-y-2">
              <Label>商品实拍图</Label>
              <div 
                className="border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-neutral-50 transition-colors relative"
                onClick={() => document.getElementById("image-upload")?.click()}
              >
                {imagePreview ? (
                  <div className="relative w-full aspect-square rounded-lg overflow-hidden">
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                      <p className="text-white font-medium">点击更换图片</p>
                    </div>
                  </div>
                ) : (
                  <div className="py-8">
                    <UploadCloud className="w-10 h-10 text-neutral-400 mx-auto mb-4" />
                    <p className="text-sm font-medium text-neutral-700">点击上传图片</p>
                    <p className="text-xs text-neutral-500 mt-1">支持 JPG, PNG 格式</p>
                  </div>
                )}
                <input 
                  id="image-upload" 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleImageUpload}
                />
              </div>
            </div>

            {/* Parameters */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>商品类别</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="选择类别" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="shoes">鞋靴 (Shoes)</SelectItem>
                    <SelectItem value="bag">箱包 (Bags)</SelectItem>
                    <SelectItem value="cosmetics">美妆 (Cosmetics)</SelectItem>
                    <SelectItem value="electronics">数码 (Electronics)</SelectItem>
                    <SelectItem value="clothing">服饰 (Clothing)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>营销卖点</Label>
                <Input 
                  placeholder="例如：轻便、防水、真皮质感..." 
                  value={sellingPoint}
                  onChange={(e) => setSellingPoint(e.target.value)}
                />
                <p className="text-xs text-neutral-500">
                  提示：输入“轻便”会自动增强悬浮感和轻盈氛围。
                </p>
              </div>

              <div className="space-y-2">
                <Label>背景风格</Label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: "minimalist", label: "极简室内" },
                    { id: "nature", label: "自然户外" },
                    { id: "marble", label: "大理石台面" },
                    { id: "neon", label: "霓虹都市" }
                  ].map((s) => (
                    <div 
                      key={s.id}
                      className={`border rounded-lg p-3 text-center cursor-pointer transition-all ${
                        style === s.id 
                          ? "border-primary bg-primary/5 text-primary font-medium" 
                          : "border-neutral-200 hover:border-primary/50 text-neutral-600"
                      }`}
                      onClick={() => setStyle(s.id)}
                    >
                      {s.label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </ScrollArea>
        <CardFooter className="pt-4 border-t">
          <Button 
            className="w-full" 
            size="lg" 
            onClick={handleGenerate}
            disabled={isGenerating || !imageFile}
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                AI 生成中...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-5 w-5" />
                一键生成大片
              </>
            )}
          </Button>
        </CardFooter>
      </Card>

      {/* Right Panel: Results */}
      <Card className="lg:col-span-8 flex flex-col h-full overflow-hidden bg-neutral-50/50">
        <CardHeader>
          <CardTitle>生成结果</CardTitle>
          <CardDescription>AI 将为您提供 4 张候选场景图</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto p-6">
          {isGenerating ? (
            <div className="h-full flex flex-col items-center justify-center text-neutral-500 space-y-4">
              <Loader2 className="w-12 h-12 animate-spin text-primary/50" />
              <p className="text-lg font-medium">正在进行智能去底与场景融合...</p>
              <p className="text-sm">这可能需要 10-20 秒，请耐心等待</p>
            </div>
          ) : results.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {results.map((url, index) => (
                <div key={index} className="group relative rounded-xl overflow-hidden border shadow-sm bg-white aspect-square">
                  <img src={url} alt={`Result ${index + 1}`} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-4">
                    <Button variant="secondary" onClick={() => setSelectedResult(url)}>
                      <Maximize2 className="mr-2 h-4 w-4" />
                      放大预览
                    </Button>
                    <Button variant="default" onClick={() => downloadImage(url)}>
                      <Download className="mr-2 h-4 w-4" />
                      下载原图
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-neutral-400">
              <ImageIcon className="w-16 h-16 mb-4 opacity-20" />
              <p>在左侧配置参数并点击生成</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Fullscreen Preview Modal */}
      {selectedResult && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 md:p-8">
          <div className="relative w-full h-full flex items-center justify-center">
            <Button 
              variant="outline" 
              size="icon" 
              className="absolute top-4 right-4 rounded-full bg-white/10 text-white border-white/20 hover:bg-white/20"
              onClick={() => setSelectedResult(null)}
            >
              ✕
            </Button>
            <img src={selectedResult} alt="Fullscreen Preview" className="max-w-full max-h-full object-contain rounded-md" />
            <Button 
              className="absolute bottom-8 shadow-lg" 
              size="lg"
              onClick={() => downloadImage(selectedResult)}
            >
              <Download className="mr-2 h-5 w-5" />
              下载高清图
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
