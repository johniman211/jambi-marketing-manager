'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  IconButton,
  Alert,
  CircularProgress,
  Divider,
  Grid,
} from '@mui/material';
import { Add, Delete } from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';

const STEPS = [
  'Founder Profile',
  'Business Identity',
  'Products',
  'Sales & Support',
  'Partnerships',
  'Memory Vault',
];

interface Product {
  name: string;
  targetUser: string;
  problems: string[];
  features: string[];
  priceRange: string;
  doNotPromise: string[];
}

const DEFAULT_PRODUCTS: Product[] = [
  { name: 'Clinic Management System', targetUser: 'Clinics and Healthcare Facilities', problems: [], features: [], priceRange: '', doNotPromise: [] },
  { name: 'NGO Internal Management System', targetUser: 'NGOs and Non-profits', problems: [], features: [], priceRange: '', doNotPromise: [] },
  { name: 'Debt Tracker System', targetUser: 'Businesses tracking debts', problems: [], features: [], priceRange: '', doNotPromise: [] },
  { name: 'School Management System', targetUser: 'Schools and Education Institutions', problems: [], features: [], priceRange: '', doNotPromise: [] },
  { name: 'Subscription Management System', targetUser: 'Subscription-based businesses', problems: [], features: [], priceRange: '', doNotPromise: [] },
];

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();
  
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // Step 1: Founder Profile
  const [role, setRole] = useState('Founder');
  const [workHours, setWorkHours] = useState('9 AM - 6 PM');
  const [reminderStrictness, setReminderStrictness] = useState('medium');
  const [priorities, setPriorities] = useState<string[]>(['Get more leads', 'Post content regularly']);
  const [languagePreference, setLanguagePreference] = useState('en');
  const [newPriority, setNewPriority] = useState('');

  // Step 2: Business Identity
  const [businessOneLiner, setBusinessOneLiner] = useState('Simple software solutions for businesses in Africa');
  const [businessDescription, setBusinessDescription] = useState('');
  const [differentiation, setDifferentiation] = useState('');
  const [mission, setMission] = useState('');

  // Step 3: Products
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);

  // Step 4: Sales & Support
  const [whatsappNumber, setWhatsappNumber] = useState('+211929385157');
  const [demoSteps, setDemoSteps] = useState('');
  const [deploymentTime, setDeploymentTime] = useState('1-2 weeks');
  const [paymentMethods, setPaymentMethods] = useState<string[]>(['Bank Transfer', 'Mobile Money']);
  const [supportPolicy, setSupportPolicy] = useState('');

  // Step 5: Partnerships
  const [idealPartners, setIdealPartners] = useState('');
  const [partnerOffer, setPartnerOffer] = useState('');
  const [threeYearGoal, setThreeYearGoal] = useState('');

  // Step 6: Memory Vault
  const [memoryVault, setMemoryVault] = useState('');

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }
      setUserId(user.id);

      // Check for existing org
      const { data: membership } = await supabase
        .from('org_members')
        .select('org_id')
        .eq('user_id', user.id)
        .single();

      if (membership) {
        setOrgId(membership.org_id);
        
        // Load existing data
        const { data: profile } = await supabase
          .from('founder_profiles')
          .select('*')
          .eq('org_id', membership.org_id)
          .single();

        if (profile) {
          if (profile.understanding_approved) {
            router.push('/dashboard');
            return;
          }
          // Populate form with existing data
          setRole(profile.role || 'Founder');
          setWorkHours(profile.work_hours || '9 AM - 6 PM');
          setReminderStrictness(profile.reminder_strictness || 'medium');
          setPriorities(profile.priorities || []);
          setLanguagePreference(profile.language_preference || 'en');
          setBusinessOneLiner(profile.business_one_liner || '');
          setBusinessDescription(profile.business_description || '');
          setDifferentiation(profile.differentiation || '');
          setMission(profile.mission || '');
          setWhatsappNumber(profile.whatsapp_number || '+211929385157');
          setDemoSteps(profile.demo_steps || '');
          setDeploymentTime(profile.deployment_time || '1-2 weeks');
          setPaymentMethods(profile.payment_methods || []);
          setSupportPolicy(profile.support_policy || '');
          setIdealPartners(profile.ideal_partners || '');
          setPartnerOffer(profile.partner_offer || '');
          setThreeYearGoal(profile.three_year_goal || '');
          setMemoryVault(profile.memory_vault || '');
        }
      }
    }
    init();
  }, [supabase, router]);

  const handleNext = () => {
    setActiveStep((prev) => prev + 1);
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const handleSave = async () => {
    setLoading(true);
    setError(null);

    try {
      let currentOrgId = orgId;

      // Create org if not exists
      if (!currentOrgId) {
        const response = await fetch('/api/onboarding/create-org', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Jambi Systems',
            slug: `jambi-${Date.now()}`,
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to create organization');
        }

        const { org: newOrg } = await response.json();
        currentOrgId = newOrg.id;
        setOrgId(currentOrgId);
      }

      // Upsert founder profile
      const profileData = {
        org_id: currentOrgId,
        role,
        work_hours: workHours,
        reminder_strictness: reminderStrictness,
        priorities,
        language_preference: languagePreference,
        business_one_liner: businessOneLiner,
        business_description: businessDescription,
        differentiation,
        mission,
        whatsapp_number: whatsappNumber,
        demo_steps: demoSteps,
        deployment_time: deploymentTime,
        payment_methods: paymentMethods,
        support_policy: supportPolicy,
        ideal_partners: idealPartners,
        partner_offer: partnerOffer,
        three_year_goal: threeYearGoal,
        memory_vault: memoryVault,
        main_site_url: 'https://jambisystems.com',
        onboarding_completed: true,
      };

      const { data: existingProfile } = await supabase
        .from('founder_profiles')
        .select('id')
        .eq('org_id', currentOrgId)
        .single();

      if (existingProfile) {
        await supabase
          .from('founder_profiles')
          .update(profileData)
          .eq('id', existingProfile.id);
      } else {
        const { data: newProfile } = await supabase
          .from('founder_profiles')
          .insert(profileData)
          .select()
          .single();

        // Add products
        if (newProfile) {
          for (const product of products) {
            await supabase.from('products').insert({
              founder_profile_id: newProfile.id,
              name: product.name,
              target_user: product.targetUser,
              problems: product.problems,
              features: product.features,
              price_range: product.priceRange,
              do_not_promise: product.doNotPromise,
            });
          }
        }
      }

      // Save onboarding version
      await supabase.from('onboarding_versions').insert({
        org_id: currentOrgId,
        version: 1,
        data: {
          step1: { role, workHours, reminderStrictness, priorities, languagePreference },
          step2: { businessOneLiner, businessDescription, differentiation, mission },
          step3: { products },
          step4: { whatsappNumber, demoSteps, deploymentTime, paymentMethods, supportPolicy },
          step5: { idealPartners, partnerOffer, threeYearGoal },
          step6: { memoryVault },
        },
        created_by: userId,
      });

      // Create brand assets from onboarding data
      const brandAssets = [
        { type: 'tone', title: 'Writing Style', content: 'Very simple English. Short sentences. Common words.' },
        { type: 'rules', title: 'Content Rules', content: 'Always include CTA. Never make fake claims. Jambi only.' },
        { type: 'audience', title: 'Target Customers', content: 'Schools, NGOs, Businesses in Africa' },
      ];

      for (const asset of brandAssets) {
        await supabase.from('brand_assets').insert({
          org_id: currentOrgId,
          type: asset.type,
          title: asset.title,
          content: asset.content,
          tags: [],
          created_by: userId,
        });
      }

      // Redirect to understanding report
      router.push('/onboarding/report');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addPriority = () => {
    if (newPriority.trim()) {
      setPriorities([...priorities, newPriority.trim()]);
      setNewPriority('');
    }
  };

  const removePriority = (index: number) => {
    setPriorities(priorities.filter((_, i) => i !== index));
  };

  const updateProduct = (index: number, field: keyof Product, value: any) => {
    const updated = [...products];
    updated[index] = { ...updated[index], [field]: value };
    setProducts(updated);
  };

  const renderStep = () => {
    switch (activeStep) {
      case 0:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>Tell us about yourself</Typography>
            <TextField
              fullWidth
              label="Your Role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              margin="normal"
            />
            <TextField
              fullWidth
              label="Work Hours"
              value={workHours}
              onChange={(e) => setWorkHours(e.target.value)}
              margin="normal"
              placeholder="e.g., 9 AM - 6 PM"
            />
            <FormControl fullWidth margin="normal">
              <InputLabel>Reminder Strictness</InputLabel>
              <Select
                value={reminderStrictness}
                label="Reminder Strictness"
                onChange={(e) => setReminderStrictness(e.target.value)}
              >
                <MenuItem value="low">Low - Gentle reminders</MenuItem>
                <MenuItem value="medium">Medium - Regular reminders</MenuItem>
                <MenuItem value="high">High - Strict deadlines</MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth margin="normal">
              <InputLabel>Language Preference</InputLabel>
              <Select
                value={languagePreference}
                label="Language Preference"
                onChange={(e) => setLanguagePreference(e.target.value)}
              >
                <MenuItem value="en">English</MenuItem>
                <MenuItem value="ar">Arabic</MenuItem>
              </Select>
            </FormControl>
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" gutterBottom>Marketing Priorities</Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
                {priorities.map((p, i) => (
                  <Chip key={i} label={p} onDelete={() => removePriority(i)} />
                ))}
              </Box>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <TextField
                  size="small"
                  placeholder="Add priority"
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addPriority()}
                />
                <Button onClick={addPriority} variant="outlined" size="small">
                  <Add />
                </Button>
              </Box>
            </Box>
          </Box>
        );

      case 1:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>Business Identity</Typography>
            <TextField
              fullWidth
              label="One-Line Description"
              value={businessOneLiner}
              onChange={(e) => setBusinessOneLiner(e.target.value)}
              margin="normal"
              placeholder="What does Jambi Systems do in one sentence?"
            />
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Full Business Description"
              value={businessDescription}
              onChange={(e) => setBusinessDescription(e.target.value)}
              margin="normal"
            />
            <TextField
              fullWidth
              multiline
              rows={2}
              label="What makes you different?"
              value={differentiation}
              onChange={(e) => setDifferentiation(e.target.value)}
              margin="normal"
            />
            <TextField
              fullWidth
              multiline
              rows={2}
              label="Mission Statement"
              value={mission}
              onChange={(e) => setMission(e.target.value)}
              margin="normal"
            />
          </Box>
        );

      case 2:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>Products</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Fill in details for each product
            </Typography>
            {products.map((product, index) => (
              <Card key={index} sx={{ mb: 2, p: 2 }}>
                <Typography variant="subtitle1" fontWeight={600}>{product.name}</Typography>
                <TextField
                  fullWidth
                  size="small"
                  label="Target User"
                  value={product.targetUser}
                  onChange={(e) => updateProduct(index, 'targetUser', e.target.value)}
                  margin="dense"
                />
                <TextField
                  fullWidth
                  size="small"
                  label="Price Range"
                  value={product.priceRange}
                  onChange={(e) => updateProduct(index, 'priceRange', e.target.value)}
                  margin="dense"
                  placeholder="e.g., $200-500/year"
                />
                <TextField
                  fullWidth
                  size="small"
                  multiline
                  rows={2}
                  label="Key Problems it Solves (one per line)"
                  value={product.problems.join('\n')}
                  onChange={(e) => updateProduct(index, 'problems', e.target.value.split('\n').filter(Boolean))}
                  margin="dense"
                />
                <TextField
                  fullWidth
                  size="small"
                  multiline
                  rows={2}
                  label="Key Features (one per line)"
                  value={product.features.join('\n')}
                  onChange={(e) => updateProduct(index, 'features', e.target.value.split('\n').filter(Boolean))}
                  margin="dense"
                />
              </Card>
            ))}
          </Box>
        );

      case 3:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>Sales & Support</Typography>
            <TextField
              fullWidth
              label="Primary WhatsApp Number"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              margin="normal"
            />
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Demo Process Steps"
              value={demoSteps}
              onChange={(e) => setDemoSteps(e.target.value)}
              margin="normal"
              placeholder="How do you typically do demos?"
            />
            <TextField
              fullWidth
              label="Typical Deployment Time"
              value={deploymentTime}
              onChange={(e) => setDeploymentTime(e.target.value)}
              margin="normal"
            />
            <TextField
              fullWidth
              label="Payment Methods (comma separated)"
              value={paymentMethods.join(', ')}
              onChange={(e) => setPaymentMethods(e.target.value.split(',').map(s => s.trim()))}
              margin="normal"
            />
            <TextField
              fullWidth
              multiline
              rows={2}
              label="Support Policy"
              value={supportPolicy}
              onChange={(e) => setSupportPolicy(e.target.value)}
              margin="normal"
            />
          </Box>
        );

      case 4:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>Partnerships</Typography>
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Ideal Partners"
              value={idealPartners}
              onChange={(e) => setIdealPartners(e.target.value)}
              margin="normal"
              placeholder="Who would be great partners for Jambi?"
            />
            <TextField
              fullWidth
              multiline
              rows={3}
              label="What can you offer partners?"
              value={partnerOffer}
              onChange={(e) => setPartnerOffer(e.target.value)}
              margin="normal"
            />
            <TextField
              fullWidth
              multiline
              rows={3}
              label="3-Year Business Goal"
              value={threeYearGoal}
              onChange={(e) => setThreeYearGoal(e.target.value)}
              margin="normal"
            />
          </Box>
        );

      case 5:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>Memory Vault</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Share anything important: your story, lessons learned, competitors to watch, values, etc.
              This helps the AI understand you better.
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={10}
              label="Your Story & Notes"
              value={memoryVault}
              onChange={(e) => setMemoryVault(e.target.value)}
              placeholder="Write freely here. Include:
- Your founder story
- Lessons learned
- Competitors
- Company values
- Any important context"
            />
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Box sx={{ maxWidth: 800, mx: 'auto', px: 2 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography variant="h4" fontWeight={600}>
            Welcome to Jambi Marketing Manager
          </Typography>
          <Typography color="text.secondary">
            Let&apos;s set up your marketing AI assistant
          </Typography>
        </Box>

        <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 4 }}>
          {STEPS.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Card>
          <CardContent sx={{ p: 4 }}>
            {renderStep()}

            <Divider sx={{ my: 3 }} />

            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Button
                disabled={activeStep === 0}
                onClick={handleBack}
              >
                Back
              </Button>
              <Box sx={{ display: 'flex', gap: 1 }}>
                {activeStep < STEPS.length - 1 ? (
                  <Button variant="contained" onClick={handleNext}>
                    Next
                  </Button>
                ) : (
                  <Button
                    variant="contained"
                    onClick={handleSave}
                    disabled={loading}
                  >
                    {loading ? <CircularProgress size={24} /> : 'Save & Generate Report'}
                  </Button>
                )}
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
