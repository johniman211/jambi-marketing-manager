'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Divider,
  Grid,
  Chip,
  Alert,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import { CheckCircle, Edit } from '@mui/icons-material';
import { createClient } from '@/lib/supabase/client';

export default function UnderstandingReportPage() {
  const router = useRouter();
  const supabase = createClient();
  
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [orgId, setOrgId] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }

      const { data: membership } = await supabase
        .from('org_members')
        .select('org_id')
        .eq('user_id', user.id)
        .single();

      if (!membership) {
        router.push('/onboarding');
        return;
      }

      setOrgId(membership.org_id);

      const { data: founderProfile } = await supabase
        .from('founder_profiles')
        .select('*')
        .eq('org_id', membership.org_id)
        .single();

      if (!founderProfile) {
        router.push('/onboarding');
        return;
      }

      if (founderProfile.understanding_approved) {
        router.push('/dashboard');
        return;
      }

      setProfile(founderProfile);

      const { data: prods } = await supabase
        .from('products')
        .select('*')
        .eq('founder_profile_id', founderProfile.id);

      setProducts(prods || []);
      setLoading(false);
    }
    loadData();
  }, [supabase, router]);

  const handleApprove = async () => {
    setApproving(true);
    
    await supabase
      .from('founder_profiles')
      .update({ understanding_approved: true })
      .eq('org_id', orgId);

    router.push('/dashboard');
  };

  const handleEdit = () => {
    router.push('/onboarding');
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Box sx={{ maxWidth: 900, mx: 'auto', px: 2 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography variant="h4" fontWeight={600}>
            Manager Understanding Report
          </Typography>
          <Typography color="text.secondary">
            Review what your Marketing Manager AI understands about Jambi Systems
          </Typography>
        </Box>

        <Alert severity="info" sx={{ mb: 3 }}>
          Please review this report carefully. Your AI Marketing Manager will use this information 
          to create all marketing content. Approve only when everything looks correct.
        </Alert>

        <Grid container spacing={3}>
          {/* Founder Profile */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight={600} gutterBottom>
                  👤 Founder Profile
                </Typography>
                <List dense>
                  <ListItem>
                    <ListItemText primary="Role" secondary={profile.role} />
                  </ListItem>
                  <ListItem>
                    <ListItemText primary="Work Hours" secondary={profile.work_hours} />
                  </ListItem>
                  <ListItem>
                    <ListItemText primary="Reminder Style" secondary={profile.reminder_strictness} />
                  </ListItem>
                  <ListItem>
                    <ListItemText primary="Language" secondary={profile.language_preference === 'en' ? 'English' : 'Arabic'} />
                  </ListItem>
                </List>
                {profile.priorities?.length > 0 && (
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="subtitle2" gutterBottom>Priorities:</Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {profile.priorities.map((p: string, i: number) => (
                        <Chip key={i} label={p} size="small" />
                      ))}
                    </Box>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Business Identity */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight={600} gutterBottom>
                  🏢 Business Identity
                </Typography>
                <Typography variant="subtitle2" color="primary">Tagline:</Typography>
                <Typography variant="body2" gutterBottom>
                  {profile.business_one_liner || 'Not set'}
                </Typography>
                
                {profile.business_description && (
                  <>
                    <Typography variant="subtitle2" color="primary" sx={{ mt: 2 }}>Description:</Typography>
                    <Typography variant="body2" gutterBottom>
                      {profile.business_description}
                    </Typography>
                  </>
                )}
                
                {profile.differentiation && (
                  <>
                    <Typography variant="subtitle2" color="primary" sx={{ mt: 2 }}>Differentiation:</Typography>
                    <Typography variant="body2" gutterBottom>
                      {profile.differentiation}
                    </Typography>
                  </>
                )}

                {profile.mission && (
                  <>
                    <Typography variant="subtitle2" color="primary" sx={{ mt: 2 }}>Mission:</Typography>
                    <Typography variant="body2">
                      {profile.mission}
                    </Typography>
                  </>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Products */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight={600} gutterBottom>
                  📦 Products
                </Typography>
                <Grid container spacing={2}>
                  {products.map((product) => (
                    <Grid item xs={12} sm={6} md={4} key={product.id}>
                      <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                        <Typography variant="subtitle1" fontWeight={600}>
                          {product.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          For: {product.target_user}
                        </Typography>
                        {product.price_range && (
                          <Typography variant="body2" color="primary">
                            {product.price_range}
                          </Typography>
                        )}
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Sales & Support */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight={600} gutterBottom>
                  💼 Sales & Support
                </Typography>
                <List dense>
                  <ListItem>
                    <ListItemText 
                      primary="WhatsApp" 
                      secondary={profile.whatsapp_number || '+211929385157'} 
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText 
                      primary="Deployment Time" 
                      secondary={profile.deployment_time || 'Not specified'} 
                    />
                  </ListItem>
                </List>
                {profile.payment_methods?.length > 0 && (
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="subtitle2" gutterBottom>Payment Methods:</Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {profile.payment_methods.map((m: string, i: number) => (
                        <Chip key={i} label={m} size="small" variant="outlined" />
                      ))}
                    </Box>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Partnerships */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight={600} gutterBottom>
                  🤝 Partnerships
                </Typography>
                {profile.ideal_partners && (
                  <>
                    <Typography variant="subtitle2" color="primary">Ideal Partners:</Typography>
                    <Typography variant="body2" gutterBottom>
                      {profile.ideal_partners}
                    </Typography>
                  </>
                )}
                {profile.partner_offer && (
                  <>
                    <Typography variant="subtitle2" color="primary" sx={{ mt: 2 }}>Partner Offer:</Typography>
                    <Typography variant="body2" gutterBottom>
                      {profile.partner_offer}
                    </Typography>
                  </>
                )}
                {profile.three_year_goal && (
                  <>
                    <Typography variant="subtitle2" color="primary" sx={{ mt: 2 }}>3-Year Goal:</Typography>
                    <Typography variant="body2">
                      {profile.three_year_goal}
                    </Typography>
                  </>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* CTA Info */}
          <Grid item xs={12}>
            <Card sx={{ bgcolor: 'primary.main', color: 'white' }}>
              <CardContent>
                <Typography variant="h6" fontWeight={600} gutterBottom>
                  📞 Contact Information for CTAs
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="subtitle2">WhatsApp:</Typography>
                    <Typography variant="body1">{profile.whatsapp_number || '+211929385157'}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="subtitle2">Website:</Typography>
                    <Typography variant="body1">{profile.main_site_url || 'jambisystems.com'}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="subtitle2">Demo Booking:</Typography>
                    <Typography variant="body1">{profile.book_demo_url || 'Not set'}</Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Divider sx={{ my: 4 }} />

        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
          <Button
            variant="outlined"
            size="large"
            startIcon={<Edit />}
            onClick={handleEdit}
          >
            Edit Information
          </Button>
          <Button
            variant="contained"
            size="large"
            startIcon={<CheckCircle />}
            onClick={handleApprove}
            disabled={approving}
          >
            {approving ? <CircularProgress size={24} /> : 'Approve & Continue'}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
