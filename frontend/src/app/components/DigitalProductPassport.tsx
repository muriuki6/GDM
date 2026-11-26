/**
 * Digital Product Passport (DPP) Component
 *
 * Core GDM feature that provides complete traceability for every garment:
 * - Unique QR code for each item
 * - Fabric type, origin bale, importer ID
 * - Grade (A/B/C) and transparency score
 * - Predicted service life
 * - KEBS certification status
 * - Defect detection results
 */

import { QRCodeSVG } from 'qrcode.react';
import { Badge } from '@/app/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { CheckCircle2, AlertCircle, Package, MapPin, Calendar, Shield } from 'lucide-react';
import { Product } from '@/app/types';

interface DigitalProductPassportProps {
  product: Product;
}

export function DigitalProductPassport({ product }: DigitalProductPassportProps) {
  const dppData = {
    id: product.id,
    name: product.name,
    grade: product.grade,
    origin: product.origin,
    importerId: product.importerId,
    fabric: product.fabricType,
    serviceLife: product.serviceLife,
    kebs: product.kebsCertified,
    transparency: product.transparencyScore
  };

  const qrValue = JSON.stringify(dppData);

  return (
    <Card className="border-primary/20">
      <CardHeader className="bg-gradient-to-br from-primary/5 to-primary/10">
        <CardTitle className="flex items-center gap-2 text-primary">
          <Shield className="w-5 h-5" />
          Digital Product Passport (DPP)
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6 space-y-6">
        {/* QR Code Section */}
        <div className="flex justify-center">
          <div className="bg-white p-4 rounded-lg shadow-sm border-2 border-primary/20">
            <QRCodeSVG
              value={qrValue}
              size={160}
              level="H"
              fgColor="#2D5F3F"
              includeMargin={true}
            />
            <p className="text-xs text-center mt-2 text-muted-foreground font-mono">
              {product.id}
            </p>
          </div>
        </div>

        {/* Traceability Data Grid */}
        <div className="grid grid-cols-2 gap-4">
          {/* Quality Grade */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <CheckCircle2 className="w-3 h-3" />
              Quality Grade
            </div>
            <Badge
              variant={product.grade === 'A' ? 'default' : product.grade === 'B' ? 'secondary' : 'outline'}
              className={product.grade === 'A' ? 'bg-success' : ''}
            >
              Grade {product.grade}
            </Badge>
          </div>

          {/* Transparency Score */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Shield className="w-3 h-3" />
              Transparency
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-muted rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all"
                  style={{ width: `${product.transparencyScore}%` }}
                />
              </div>
              <span className="text-sm font-medium">{product.transparencyScore}%</span>
            </div>
          </div>

          {/* Origin Bale */}
          <div className="space-y-1 col-span-2">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="w-3 h-3" />
              Origin Bale
            </div>
            <p className="text-sm font-medium">{product.origin}</p>
          </div>

          {/* Importer ID */}
          <div className="space-y-1 col-span-2">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Package className="w-3 h-3" />
              Importer ID
            </div>
            <p className="text-sm font-mono text-primary">{product.importerId}</p>
          </div>

          {/* Fabric Type */}
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Fabric Type</div>
            <p className="text-sm font-medium">{product.fabricType}</p>
          </div>

          {/* Service Life */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="w-3 h-3" />
              Service Life
            </div>
            <p className="text-sm font-medium">{product.serviceLife} months</p>
          </div>
        </div>

        {/* KEBS Certification */}
        <div className={`p-3 rounded-lg border-2 ${product.kebsCertified ? 'bg-success/5 border-success/30' : 'bg-destructive/5 border-destructive/30'}`}>
          <div className="flex items-center gap-2">
            {product.kebsCertified ? (
              <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
            )}
            <div>
              <p className="text-sm font-medium">
                {product.kebsCertified ? 'KEBS Certified' : 'Not KEBS Certified'}
              </p>
              <p className="text-xs text-muted-foreground">
                {product.kebsCertified
                  ? 'Meets KS EAS 356:2019 standards'
                  : 'Certificate of Conformity pending'}
              </p>
            </div>
          </div>
        </div>

        {/* Defects (if any) */}
        {product.defects.length > 0 && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-amber-900">Detected Issues</p>
                <ul className="text-xs text-amber-700 mt-1 space-y-1">
                  {product.defects.map((defect, idx) => (
                    <li key={idx}>• {defect}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Eco-Certified Badge */}
        {product.isEcoCertified && (
          <div className="flex items-center justify-center gap-2 py-2">
            <Badge variant="outline" className="border-primary text-primary">
              ♻️ Eco-Certified Item
            </Badge>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
